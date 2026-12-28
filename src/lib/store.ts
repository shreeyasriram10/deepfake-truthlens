import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { useEffect, useState } from 'react';
import type { Analysis } from './forensics/types';

export type CaseStatus = 'open' | 'in_review' | 'closed';
export type Priority = 'low' | 'medium' | 'high';

export interface Investigation {
  id: string;
  ref: string;
  title: string;
  description: string;
  status: CaseStatus;
  priority: Priority;
  tags: string[];
  analysisIds: string[];
  notes: { id: string; at: string; text: string }[];
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export type EventType = 'analysis' | 'investigation' | 'report' | 'evidence' | 'note' | 'compare' | 'deletion' | 'account';

export interface AuditEvent {
  id: string;
  at: string;
  type: EventType;
  text: string;
  analysisId?: string;
  investigationId?: string;
  sha256?: string;
  read: boolean;
  failed?: boolean;
}

export interface Settings {
  runModels: boolean;
  keepOriginals: boolean;
  retentionDays: number;
  consented: boolean;
  highContrast: boolean;
}
export const DEFAULT_SETTINGS: Settings = { runModels: true, keepOriginals: true, retentionDays: 0, consented: false, highContrast: false };

interface Schema extends DBSchema {
  analyses: { key: string; value: Analysis };
  investigations: { key: string; value: Investigation };
  events: { key: string; value: AuditEvent };
  originals: { key: string; value: { id: string; blob: Blob } };
  kv: { key: string; value: unknown };
}

let dbp: Promise<IDBPDatabase<Schema>> | null = null;
const db = () =>
  (dbp ??= openDB<Schema>('truthlens', 1, {
    upgrade(d) {
      for (const s of ['analyses', 'investigations', 'events', 'originals'] as const) d.createObjectStore(s, { keyPath: 'id' });
      d.createObjectStore('kv');
    },
  }));

const bus = new EventTarget();
const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('truthlens');
channel?.addEventListener('message', () => bus.dispatchEvent(new Event('change')));
const changed = () => {
  bus.dispatchEvent(new Event('change'));
  channel?.postMessage(1);
};

/** Re-runs a query whenever local data changes, in this tab or another one. */
export function useLive<T>(query: () => Promise<T>, deps: unknown[] = []): { data: T | undefined; error: string | null } {
  const [state, set] = useState<{ data: T | undefined; error: string | null }>({ data: undefined, error: null });
  useEffect(() => {
    let live = true;
    const run = () =>
      query().then(
        (data) => live && set({ data, error: null }),
        (e) => live && set({ data: undefined, error: e instanceof Error ? e.message : String(e) }),
      );
    run();
    bus.addEventListener('change', run);
    return () => {
      live = false;
      bus.removeEventListener('change', run);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state;
}

const newest = <T extends { createdAt?: string; at?: string }>(a: T, b: T) => (b.createdAt ?? b.at ?? '').localeCompare(a.createdAt ?? a.at ?? '');
const now = () => new Date().toISOString();

export async function log(e: Omit<AuditEvent, 'id' | 'at' | 'read'>) {
  await (await db()).put('events', { ...e, id: crypto.randomUUID(), at: now(), read: false });
  changed();
}

export const store = {
  async analyses() {
    return (await (await db()).getAll('analyses')).sort(newest);
  },
  async analysis(id: string) {
    return (await (await db()).get('analyses', id)) ?? null;
  },
  async original(id: string) {
    return (await (await db()).get('originals', id))?.blob ?? null;
  },
  async saveAnalysis(a: Analysis, original?: Blob) {
    const d = await db();
    await d.put('analyses', a);
    if (original) await d.put('originals', { id: a.id, blob: original }).catch(() => undefined);
    await log({ type: 'analysis', text: `Analysed ${a.file.name}`, analysisId: a.id, sha256: a.file.sha256 });
  },
  async deleteAnalysis(id: string) {
    const d = await db();
    const a = await d.get('analyses', id);
    await d.delete('analyses', id);
    await d.delete('originals', id);
    for (const c of await d.getAll('investigations'))
      if (c.analysisIds.includes(id)) await d.put('investigations', { ...c, analysisIds: c.analysisIds.filter((x) => x !== id), updatedAt: now() });
    if (a) await log({ type: 'deletion', text: `Deleted the analysis of ${a.file.name}`, sha256: a.file.sha256 });
  },
  async investigations() {
    return (await (await db()).getAll('investigations')).sort(newest);
  },
  async investigation(id: string) {
    return (await (await db()).get('investigations', id)) ?? null;
  },
  async createInvestigation(title: string, description = ''): Promise<Investigation> {
    const t = now();
    const id = crypto.randomUUID();
    const c: Investigation = { id, ref: `INV-${t.slice(0, 10).replaceAll('-', '')}-${id.slice(0, 4).toUpperCase()}`, title, description, status: 'open', priority: 'medium', tags: [], analysisIds: [], notes: [], archived: false, createdAt: t, updatedAt: t };
    await (await db()).put('investigations', c);
    await log({ type: 'investigation', text: `Opened ${c.ref}: ${title}`, investigationId: id });
    return c;
  },
  /** Read and write in one transaction, so two quick edits cannot overwrite each other. */
  async updateInvestigation(id: string, patch: (c: Investigation) => Partial<Investigation>, event?: Pick<AuditEvent, 'type' | 'text'> & Partial<AuditEvent>) {
    const tx = (await db()).transaction('investigations', 'readwrite');
    const c = await tx.store.get(id);
    if (!c) throw new Error('This investigation no longer exists.');
    await tx.store.put({ ...c, ...patch(c), updatedAt: now() });
    await tx.done;
    if (event) await log({ ...event, investigationId: id });
    else changed();
  },
  async deleteInvestigation(id: string) {
    const d = await db();
    const c = await d.get('investigations', id);
    await d.delete('investigations', id);
    if (c) await log({ type: 'deletion', text: `Deleted ${c.ref}: ${c.title}` });
  },
  async events() {
    return (await (await db()).getAll('events')).sort(newest);
  },
  async markRead() {
    const tx = (await db()).transaction('events', 'readwrite');
    for (const e of await tx.store.getAll()) if (!e.read) await tx.store.put({ ...e, read: true });
    await tx.done;
    changed();
  },
  async settings(): Promise<Settings> {
    return { ...DEFAULT_SETTINGS, ...((await (await db()).get('kv', 'settings')) as Partial<Settings> | undefined) };
  },
  async saveSettings(p: Partial<Settings>) {
    await (await db()).put('kv', { ...(await store.settings()), ...p }, 'settings');
    changed();
  },
  async lessons(): Promise<Record<string, number>> {
    return ((await (await db()).get('kv', 'lessons')) as Record<string, number>) ?? {};
  },
  async saveLesson(id: string, score: number) {
    const l = await store.lessons();
    await (await db()).put('kv', { ...l, [id]: Math.max(score, l[id] ?? 0) }, 'lessons');
    changed();
  },
  async applyRetention() {
    const { retentionDays } = await store.settings();
    if (!retentionDays) return 0;
    const cut = Date.now() - retentionDays * 864e5;
    const old = (await store.analyses()).filter((a) => +new Date(a.createdAt) < cut);
    for (const a of old) await store.deleteAnalysis(a.id);
    return old.length;
  },
  /** Used by cloud sync. The newer copy of an investigation wins. */
  async importAll(analyses: Analysis[], cases: Investigation[]) {
    const d = await db();
    for (const a of analyses) if (!(await d.get('analyses', a.id))) await d.put('analyses', a);
    for (const c of cases) {
      const mine = await d.get('investigations', c.id);
      if (!mine || mine.updatedAt < c.updatedAt) await d.put('investigations', c);
    }
    changed();
  },
  async wipe() {
    const d = await db();
    for (const s of ['analyses', 'investigations', 'events', 'originals', 'kv'] as const) await d.clear(s);
    changed();
  },
};

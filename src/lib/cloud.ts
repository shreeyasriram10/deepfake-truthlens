import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import type { Analysis } from './forensics/types';
import { store, type Investigation } from './store';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const cloud: SupabaseClient | null = url && key ? createClient(url, key) : null;

export function useUser(): { user: User | null; ready: boolean; recovering: boolean } {
  const [s, set] = useState({ user: null as User | null, ready: !cloud, recovering: false });
  useEffect(() => {
    if (!cloud) return;
    cloud.auth.getSession().then(({ data }) => set((p) => ({ ...p, user: data.session?.user ?? null, ready: true })));
    const { data } = cloud.auth.onAuthStateChange((ev, session) => set((p) => ({ user: session?.user ?? null, ready: true, recovering: ev === 'PASSWORD_RECOVERY' || (p.recovering && ev !== 'USER_UPDATED' && ev !== 'SIGNED_OUT') })));
    return () => data.subscription.unsubscribe();
  }, []);
  return s;
}

/** Remove every picture of the media, so a backup holds findings only. */
export const stripMedia = (a: Analysis): Analysis => ({ ...a, thumb: undefined, artifacts: [], timeline: a.timeline.map((t) => ({ ...t, thumb: undefined })) });

const check = <T>(r: { data: T; error: { message: string } | null }) => {
  if (r.error) throw new Error(r.error.message);
  return r.data;
};

export async function syncNow(): Promise<{ analyses: number; investigations: number }> {
  if (!cloud) throw new Error('Cloud backup is not configured.');
  const [mine, cases] = [await store.analyses(), await store.investigations()];
  const remoteCases = check(await cloud.from('investigations').select('id,updated_at,data')) as { id: string; updated_at: string; data: Investigation }[];
  if (mine.length)
    check(await cloud.from('analyses').upsert(mine.map((a) => ({ id: a.id, kind: a.kind, sha256: a.file.sha256, classification: a.classification, created_at: a.createdAt, data: stripMedia(a) })), { onConflict: 'id', ignoreDuplicates: true }));
  const newer = cases.filter((c) => {
    const r = remoteCases.find((x) => x.id === c.id);
    return !r || +new Date(r.updated_at) < +new Date(c.updatedAt);
  });
  if (newer.length) {
    check(await cloud.from('investigations').upsert(newer.map((c) => ({ id: c.id, ref: c.ref, title: c.title, status: c.status, priority: c.priority, created_at: c.createdAt, updated_at: c.updatedAt, data: c }))));
    check(await cloud.from('investigation_analyses').delete().in('investigation_id', newer.map((c) => c.id)));
    const links = newer.flatMap((c) => c.analysisIds.map((a) => ({ investigation_id: c.id, analysis_id: a })));
    if (links.length) check(await cloud.from('investigation_analyses').insert(links));
  }
  const remote = check(await cloud.from('analyses').select('data').order('created_at', { ascending: false }).limit(1000)) as { data: Analysis }[];
  await store.importAll(remote.map((r) => r.data), remoteCases.map((r) => r.data));
  return { analyses: remote.length, investigations: (await store.investigations()).length };
}

export async function deleteCloudCopy() {
  if (!cloud) return;
  const { data } = await cloud.auth.getUser();
  if (!data.user) throw new Error('Sign in first.');
  check(await cloud.from('investigations').delete().eq('user_id', data.user.id));
  check(await cloud.from('analyses').delete().eq('user_id', data.user.id));
}

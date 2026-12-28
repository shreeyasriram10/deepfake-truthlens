import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { GlowButton } from '@/components/common/GlowButton';
import { Empty, field, Notice, Page, Panel, ResultPill, when } from '@/components/common/ui';
import type { Analysis } from '@/lib/forensics/types';
import { removeInvestigation } from '@/lib/remove';
import { analysesCsv, buildReport, download, reportPdf } from '@/lib/report';
import { log, store, useLive, type Investigation, type Priority, type CaseStatus } from '@/lib/store';
import { STATUS_LABEL } from './InvestigationsPage';

export function InvestigationPage() {
  const { id = '' } = useParams();
  const go = useNavigate();
  const { data: c } = useLive(() => store.investigation(id), [id]);
  const { data } = useLive(async () => ({ analyses: await store.analyses(), events: (await store.events()).filter((e) => e.investigationId === id) }), [id]);
  const [note, setNote] = useState('');
  const [tag, setTag] = useState('');
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  useEffect(() => {
    if (c) {
      setTitle(c.title);
      setDesc(c.description);
    }
    // Only when a different case opens, so that typing is never overwritten.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c?.id]);

  if (c === undefined || !data) return <Page title="Investigation"><p role="status">Loading</p></Page>;
  if (c === null)
    return (
      <Page title="Investigation not found">
        <Empty title="This investigation is not in this browser" action={<GlowButton asChild><Link to="/investigations">All investigations</Link></GlowButton>}>
          It may have been deleted, or created on another device.
        </Empty>
      </Page>
    );

  const files = c.analysisIds.map((x) => data.analyses.find((a) => a.id === x)).filter((a): a is Analysis => !!a);
  const others = data.analyses.filter((a) => !c.analysisIds.includes(a.id));
  const update = (patch: (c: Investigation) => Partial<Investigation>, text?: string) => store.updateInvestigation(c.id, patch, text ? { type: 'investigation', text } : undefined).catch((e) => toast.error(e.message));

  async function addNote(e: FormEvent) {
    e.preventDefault();
    const text = note.trim();
    if (!text) return;
    await store.updateInvestigation(c!.id, (x) => ({ notes: [{ id: crypto.randomUUID(), at: new Date().toISOString(), text }, ...x.notes] }), { type: 'note', text: 'Added a note' });
    setNote('');
  }
  async function exportCase(kind: 'pdf' | 'json' | 'csv') {
    setBusy(true);
    try {
      const name = `truthlens-${c!.ref}`;
      if (kind === 'csv') download(`${name}.csv`, `\ufeff${analysesCsv(files)}`, 'text/csv');
      else {
        const r = await buildReport(files, c);
        if (kind === 'pdf') download(`${name}.pdf`, await reportPdf(r, files));
        else download(`${name}.json`, JSON.stringify({ ...r, investigation: c, auditTrail: data!.events }, null, 2));
        await log({ type: 'report', text: `Created ${r.content.reportId}`, investigationId: c!.id, sha256: r.contentHash });
        if (r.seal.status === 'unsealed') toast.message('Report saved without a verification ID', { description: r.seal.reason });
      }
    } catch (e) {
      toast.error(`Export failed: ${e instanceof Error ? e.message : e}`);
    }
    setBusy(false);
  }
  const counts = files.reduce<Record<string, number>>((m, f) => ({ ...m, [f.classification]: (m[f.classification] ?? 0) + 1 }), {});

  return (
    <Page
      title={c.title}
      intro={c.ref}
      back={{ to: '/investigations', label: 'Investigations' }}
      actions={
        <>
          <GlowButton size="sm" disabled={busy || !files.length} onClick={() => exportCase('pdf')}>
            PDF report
          </GlowButton>
          <GlowButton size="sm" variant="outline" disabled={busy || !files.length} onClick={() => exportCase('json')}>
            Full export (JSON)
          </GlowButton>
          <GlowButton size="sm" variant="outline" disabled={busy || !files.length} onClick={() => exportCase('csv')}>
            CSV
          </GlowButton>
        </>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-6">
          <Panel title="Evidence" aside={<GlowButton size="sm" variant="outline" asChild><Link to={`/analyze?case=${c.id}`}>Analyze new files</Link></GlowButton>}>
            {counts.potentially_manipulated && counts.no_manipulation_detected ? (
              <Notice tone="warn" className="mb-4">
                Results differ between files in this case: {counts.potentially_manipulated} potentially manipulated and {counts.no_manipulation_detected} with nothing detected. Compare them directly before drawing a conclusion.
              </Notice>
            ) : null}
            <ul className="space-y-3">
              {files.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-white/10 p-3">
                  {a.thumb && <img src={a.thumb} alt="" className="h-12 w-12 rounded-lg object-cover" />}
                  <Link to={`/results/${a.id}`} className="min-w-0 flex-1 basis-40 hover:text-cyan-glow">
                    <span className="block truncate font-medium">{a.file.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">SHA-256 {a.file.sha256}</span>
                  </Link>
                  <ResultPill value={a.classification} />
                  <button type="button" className="text-sm text-muted-foreground hover:text-red-300" onClick={() => store.updateInvestigation(c.id, (x) => ({ analysisIds: x.analysisIds.filter((y) => y !== a.id) }), { type: 'evidence', text: `Removed ${a.file.name} from evidence`, sha256: a.file.sha256 })}>
                    Remove
                  </button>
                </li>
              ))}
            </ul>
            {!files.length && <p className="text-sm text-muted-foreground">No files yet. Analyze a new file, or add one you already analysed.</p>}
            {others.length > 0 && (
              <select
                className={`${field} mt-4`}
                aria-label="Add an existing result"
                value=""
                onChange={(e) => {
                  const a = others.find((x) => x.id === e.target.value);
                  if (a) store.updateInvestigation(c.id, (x) => ({ analysisIds: [...x.analysisIds, a.id] }), { type: 'evidence', text: `Added ${a.file.name} as evidence`, analysisId: a.id, sha256: a.file.sha256 });
                }}
              >
                <option value="">Add an existing result</option>
                {others.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.file.name} ({when(a.createdAt)})
                  </option>
                ))}
              </select>
            )}
          </Panel>
          <Panel title="Notes">
            <form onSubmit={addNote} className="space-y-3">
              <textarea rows={3} maxLength={4000} value={note} onChange={(e) => setNote(e.target.value)} aria-label="New note" placeholder="Write a note" className={field} />
              <GlowButton type="submit" size="sm" disabled={!note.trim()}>
                Add note
              </GlowButton>
            </form>
            <ul className="mt-5 space-y-4">
              {c.notes.map((n) => (
                <li key={n.id} className="border-l-2 border-cyan-glow/30 pl-4 text-sm">
                  <p className="whitespace-pre-wrap break-words">{n.text}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {when(n.at)}{' '}
                    <button type="button" className="ml-2 hover:text-red-300" onClick={() => store.updateInvestigation(c.id, (x) => ({ notes: x.notes.filter((y) => y.id !== n.id) }), { type: 'note', text: 'Deleted a note' })}>
                      Delete
                    </button>
                  </p>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
        <aside className="min-w-0 space-y-6">
          <Panel title="Details">
            <div className="space-y-4 text-sm">
              <label className="block">
                Title
                <input className={`${field} mt-1`} maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} onBlur={() => (title.trim() ? title.trim() !== c.title && update(() => ({ title: title.trim() }), `Renamed to ${title.trim()}`) : setTitle(c.title))} />
              </label>
              <label className="block">
                Description
                <textarea className={`${field} mt-1`} rows={3} maxLength={4000} value={desc} onChange={(e) => setDesc(e.target.value)} onBlur={() => desc !== c.description && update(() => ({ description: desc }), 'Edited the description')} />
              </label>
              <label className="block">
                Status
                <select className={`${field} mt-1`} value={c.status} onChange={(e) => {
                    // Read the value now. The patch runs later, when React has already reset the control.
                    const status = e.target.value as CaseStatus;
                    update(() => ({ status }), `Status set to ${STATUS_LABEL[status].toLowerCase()}`);
                  }}>
                  {Object.entries(STATUS_LABEL).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                Priority
                <select className={`${field} mt-1`} value={c.priority} onChange={(e) => {
                    const priority = e.target.value as Priority;
                    update(() => ({ priority }), `Priority set to ${priority}`);
                  }}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </label>
              <div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const t = tag.trim().toLowerCase();
                    if (t) update((x) => ({ tags: [...new Set([...x.tags, t])] }));
                    setTag('');
                  }}
                >
                  <label>
                    Tags
                    <input className={`${field} mt-1`} maxLength={40} value={tag} onChange={(e) => setTag(e.target.value)} placeholder="Type a tag and press Enter" />
                  </label>
                </form>
                <div className="mt-2 flex flex-wrap gap-2">
                  {c.tags.map((t) => (
                    <button key={t} type="button" aria-label={`Remove tag ${t}`} onClick={() => update((x) => ({ tags: x.tags.filter((y) => y !== t) }))} className="rounded-full border border-white/15 px-3 py-1 text-xs hover:border-red-400/50">
                      {t} ×
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-2 border-t border-white/10 pt-4">
                <GlowButton size="sm" variant="ghost" onClick={() => update((x) => ({ archived: !x.archived }), c.archived ? 'Restored from the archive' : 'Archived')}>
                  {c.archived ? 'Restore' : 'Archive'}
                </GlowButton>
                <GlowButton size="sm" variant="danger" onBlur={() => setConfirming(false)} onClick={() => (confirming ? removeInvestigation(c.id).then(() => go('/investigations'), (e) => toast.error(e.message)) : setConfirming(true))}>
                  {confirming ? 'Delete for good?' : 'Delete'}
                </GlowButton>
              </div>
            </div>
          </Panel>
          <Panel title="Evidence trail">
            <ol data-lenis-prevent className="max-h-96 space-y-3 overflow-y-auto text-sm">
              {data.events.map((e) => (
                <li key={e.id} className="border-l-2 border-white/15 pl-3">
                  <span className="block break-words">{e.text}</span>
                  <span className="text-xs text-muted-foreground">{when(e.at)}</span>
                  {e.sha256 && <span className="block truncate text-xs text-muted-foreground">SHA-256 {e.sha256}</span>}
                </li>
              ))}
            </ol>
          </Panel>
        </aside>
      </div>
    </Page>
  );
}

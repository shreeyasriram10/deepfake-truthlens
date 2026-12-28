import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GlowButton } from '@/components/common/GlowButton';
import { Empty, field, Page, Panel, when } from '@/components/common/ui';
import { store, useLive, type CaseStatus } from '@/lib/store';

export const STATUS_LABEL: Record<CaseStatus, string> = { open: 'Open', in_review: 'In review', closed: 'Closed' };

export function InvestigationsPage() {
  const { data: all } = useLive(() => store.investigations());
  const go = useNavigate();
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [archived, setArchived] = useState(false);
  const list = (all ?? []).filter((c) => c.archived === archived && (!status || c.status === status) && `${c.title} ${c.ref} ${c.description} ${c.tags.join(' ')}`.toLowerCase().includes(q.toLowerCase()));

  async function create(e: FormEvent) {
    e.preventDefault();
    if (title.trim()) go(`/investigations/${(await store.createInvestigation(title.trim(), desc.trim())).id}`);
  }

  return (
    <Page title="Investigations" intro="Group related files into a case, add notes and export everything together." actions={<GlowButton size="sm" onClick={() => setCreating(!creating)}>{creating ? 'Cancel' : 'New investigation'}</GlowButton>}>
      {creating && (
        <Panel className="mb-6" title="New investigation">
          <form onSubmit={create} className="space-y-3">
            <input autoFocus required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" aria-label="Title" className={field} />
            <textarea rows={3} maxLength={4000} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="What are you trying to find out? (optional)" aria-label="Description" className={field} />
            <GlowButton type="submit">Create investigation</GlowButton>
          </form>
        </Panel>
      )}
      {all && !all.length && !creating && (
        <Empty title="No investigations yet" action={<GlowButton onClick={() => setCreating(true)}>New investigation</GlowButton>}>
          Open one to keep files, findings and notes about the same story together.
        </Empty>
      )}
      {!!all?.length && (
        <>
          <div className="mb-6 grid items-center gap-3 sm:grid-cols-[1fr_auto_auto]">
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Title, ID or tag" aria-label="Search investigations" className={field} />
            <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status" className={field}>
              <option value="">Any status</option>
              {Object.entries(STATUS_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={archived} onChange={(e) => setArchived(e.target.checked)} className="accent-cyan-400" /> Archived
            </label>
          </div>
          <ul className="space-y-3">
            {list.map((c) => (
              <li key={c.id}>
                <Link to={`/investigations/${c.id}`} className="glass flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5 transition-colors hover:border-cyan-glow/40">
                  <span className="min-w-0">
                    <span className="block break-words font-display text-lg font-semibold">{c.title}</span>
                    <span className="text-sm text-muted-foreground">
                      {c.ref} · {c.analysisIds.length} file{c.analysisIds.length === 1 ? '' : 's'} · updated {when(c.updatedAt)}
                    </span>
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {STATUS_LABEL[c.status]} · {c.priority} priority
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {!list.length && <p className="py-10 text-center text-muted-foreground">{archived ? 'Nothing is archived.' : 'No investigations match these filters.'}</p>}
        </>
      )}
    </Page>
  );
}

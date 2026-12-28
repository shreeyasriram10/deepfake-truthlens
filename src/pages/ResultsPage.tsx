import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { GlowButton } from '@/components/common/GlowButton';
import { bytes, Empty, field, Notice, Page, ResultPill, SHORT_LABEL, when } from '@/components/common/ui';
import type { Classification, MediaKind } from '@/lib/forensics/types';
import { analysesCsv, download } from '@/lib/report';
import { store, useLive } from '@/lib/store';

const PER = 12;

export function ResultsPage() {
  const { data: all, error } = useLive(() => store.analyses());
  const [sp] = useSearchParams();
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<MediaKind | ''>((sp.get('kind') as MediaKind) || '');
  const [cls, setCls] = useState<Classification | ''>((sp.get('result') as Classification) || '');
  const [sort, setSort] = useState('new');
  const [page, setPage] = useState(0);
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    const l = (all ?? []).filter((a) => (!kind || a.kind === kind) && (!cls || a.classification === cls) && (!t || `${a.file.name} ${a.file.sha256}`.toLowerCase().includes(t)));
    if (sort === 'old') l.reverse();
    if (sort === 'name') l.sort((a, b) => a.file.name.localeCompare(b.file.name));
    if (sort === 'size') l.sort((a, b) => b.file.size - a.file.size);
    return l;
  }, [all, q, kind, cls, sort]);
  const pages = Math.max(1, Math.ceil(list.length / PER));
  const p = Math.min(page, pages - 1);
  const pick = <T,>(f: (v: T) => void) => (e: { target: { value: string } }) => {
    f(e.target.value as T);
    setPage(0);
  };

  return (
    <Page
      title="Results"
      intro="Every analysis saved in this browser."
      actions={
        !!all?.length && (
          <>
            <GlowButton size="sm" variant="outline" onClick={() => download('truthlens-results.csv', `\ufeff${analysesCsv(list)}`, 'text/csv')}>
              Export CSV
            </GlowButton>
            <GlowButton size="sm" asChild>
              <Link to="/analyze">Analyze a file</Link>
            </GlowButton>
          </>
        )
      }
    >
      {error && <Notice tone="error">Your saved results could not be opened: {error}. Private browsing windows can block storage.</Notice>}
      {all && !all.length && (
        <Empty
          title="No results yet"
          action={
            <GlowButton asChild>
              <Link to="/analyze">Analyze a file</Link>
            </GlowButton>
          }
        >
          Analyze an image, video or recording and the full report will be saved here.
        </Empty>
      )}
      {!!all?.length && (
        <>
          <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_auto_auto_auto]">
            <input type="search" value={q} onChange={pick(setQ)} placeholder="File name or SHA-256" aria-label="Search results" className={field} />
            <select value={kind} onChange={pick(setKind)} aria-label="Media type" className={field}>
              <option value="">All media</option>
              <option value="image">Images</option>
              <option value="video">Video</option>
              <option value="audio">Audio</option>
            </select>
            <select value={cls} onChange={pick(setCls)} aria-label="Result" className={field}>
              <option value="">All results</option>
              {(['potentially_manipulated', 'no_manipulation_detected', 'inconclusive'] as const).map((c) => (
                <option key={c} value={c}>
                  {SHORT_LABEL[c]}
                </option>
              ))}
            </select>
            <select value={sort} onChange={pick(setSort)} aria-label="Sort" className={field}>
              <option value="new">Newest first</option>
              <option value="old">Oldest first</option>
              <option value="name">Name</option>
              <option value="size">Largest first</option>
            </select>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.slice(p * PER, p * PER + PER).map((a) => (
              <li key={a.id}>
                <Link to={`/results/${a.id}`} className="glass flex h-full gap-4 rounded-2xl p-4 transition-colors hover:border-cyan-glow/40">
                  {a.thumb ? <img src={a.thumb} alt="" className="h-20 w-20 shrink-0 rounded-lg object-cover" /> : <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-white/5 text-xs text-muted-foreground">{a.kind}</span>}
                  <span className="min-w-0 space-y-1.5">
                    <span className="block truncate font-medium">{a.file.name}</span>
                    <ResultPill value={a.classification} />
                    <span className="block text-xs text-muted-foreground">
                      {when(a.createdAt)} · {bytes(a.file.size)}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {!list.length && <p className="py-10 text-center text-muted-foreground">No results match these filters.</p>}
          {pages > 1 && (
            <nav aria-label="Pages" className="mt-8 flex items-center justify-center gap-4 text-sm">
              <GlowButton size="sm" variant="ghost" disabled={p === 0} onClick={() => setPage(p - 1)}>
                Previous
              </GlowButton>
              Page {p + 1} of {pages}
              <GlowButton size="sm" variant="ghost" disabled={p >= pages - 1} onClick={() => setPage(p + 1)}>
                Next
              </GlowButton>
            </nav>
          )}
        </>
      )}
    </Page>
  );
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { GlowButton } from '@/components/common/GlowButton';
import { Empty, field, Page, Panel, ResultPill, SHORT_LABEL, TONE, when } from '@/components/common/ui';
import type { Classification, MediaKind } from '@/lib/forensics/types';
import { store, useLive } from '@/lib/store';

const KINDS: [MediaKind, string][] = [['image', 'Images'], ['video', 'Video'], ['audio', 'Audio']];
const CLASSES: Classification[] = ['potentially_manipulated', 'inconclusive', 'no_manipulation_detected'];
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

export function DashboardPage() {
  const { data } = useLive(async () => ({ analyses: await store.analyses(), cases: await store.investigations(), events: await store.events() }));
  const [days, setDays] = useState(14);
  if (!data) return <Page title="Dashboard"><p role="status">Loading</p></Page>;
  if (!data.analyses.length)
    return (
      <Page title="Dashboard">
        <Empty title="Nothing to chart yet" action={<GlowButton asChild><Link to="/analyze">Analyze a file</Link></GlowButton>}>
          Your totals, trends and recent activity appear here once you analyse some media. No sample numbers are shown.
        </Empty>
      </Page>
    );
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - days + 1);
  const list = data.analyses.filter((a) => new Date(a.createdAt) >= start);
  const cols = Array.from({ length: days }, (_, i) => {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    const at = list.filter((a) => dayKey(new Date(a.createdAt)) === dayKey(d));
    return { d, total: at.length, by: CLASSES.map((c) => at.filter((a) => a.classification === c).length) };
  });
  const top = Math.max(1, ...cols.map((c) => c.total));
  const count = (c: Classification) => list.filter((a) => a.classification === c).length;
  const avg = list.length ? list.reduce((s, a) => s + a.durationMs, 0) / list.length / 1000 : 0;
  const failed = data.events.filter((e) => e.failed && new Date(e.at) >= start).length;
  const models = [...new Map(list.flatMap((a) => a.models).map((m) => [m.key, m.name]))].map(([key, name]) => {
    const runs = list.flatMap((a) => a.models).filter((m) => m.key === key);
    return { name, ok: runs.filter((r) => r.status === 'completed').length, bad: runs.filter((r) => r.status === 'failed').length, skip: runs.filter((r) => r.status === 'skipped').length };
  });

  return (
    <Page
      title="Dashboard"
      intro="Counted from the analyses saved in this browser."
      actions={
        <select value={days} onChange={(e) => setDays(+e.target.value)} aria-label="Date range" className={field}>
          <option value={7}>Last 7 days</option>
          <option value={14}>Last 14 days</option>
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
        </select>
      }
    >
      <dl className="mb-6 grid grid-cols-2 gap-x-6 gap-y-6 border-y border-white/10 py-6 sm:grid-cols-3 lg:grid-cols-6">
        {(
          [
            ['Files analysed', list.length, '/results'],
            ['Potentially manipulated', count('potentially_manipulated'), '/results?result=potentially_manipulated'],
            ['Inconclusive', count('inconclusive'), '/results?result=inconclusive'],
            ['Nothing detected', count('no_manipulation_detected'), '/results?result=no_manipulation_detected'],
            ['Failed', failed, null],
            ['Average time', `${avg.toFixed(1)} s`, null],
          ] as [string, string | number, string | null][]
        ).map(([k, v, href]) => (
          <div key={k}>
            <dt className="text-sm text-muted-foreground">{k}</dt>
            <dd className="mt-1 font-display text-3xl font-semibold tabular-nums">
              {href ? (
                <Link to={href} className="hover:text-cyan-glow">
                  {v}
                </Link>
              ) : (
                v
              )}
            </dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Analyses per day" className="lg:col-span-2">
          <div className="flex h-52 items-end gap-1" role="img" aria-label={`Analyses per day, ${list.length} in total`}>
            {cols.map((c) => (
              <div key={+c.d} className="flex h-full min-w-0 flex-1 flex-col justify-end" title={`${c.d.toLocaleDateString()}: ${c.total}`}>
                {c.by.map((n, i) => n > 0 && <div key={i} className="mb-px w-full rounded-sm" style={{ height: `${(n / top) * 100}%`, background: TONE[CLASSES[i]].hex }} />)}
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between border-t border-white/10 pt-2 text-xs text-muted-foreground">
            <span>{cols[0].d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
            <span>Most in one day: {top}</span>
            <span>Today</span>
          </div>
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
            {CLASSES.map((c) => (
              <li key={c} className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ background: TONE[c].hex }} />
                {SHORT_LABEL[c]}
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="By media type">
          <ul className="space-y-4">
            {KINDS.map(([k, l]) => {
              const n = list.filter((a) => a.kind === k).length;
              return (
                <li key={k}>
                  <Link to={`/results?kind=${k}`} className="block hover:text-cyan-glow">
                    <span className="flex justify-between text-sm">
                      <span>{l}</span>
                      <span className="tabular-nums">{n}</span>
                    </span>
                    <span className="mt-1.5 block h-2 rounded-full bg-white/10">
                      <span className="block h-full rounded-full bg-cyan-glow" style={{ width: `${list.length ? (n / list.length) * 100 : 0}%` }} />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Panel>
        <Panel title="Recent results" className="lg:col-span-2">
          <ul className="divide-y divide-white/10">
            {data.analyses.slice(0, 6).map((a) => (
              <li key={a.id}>
                <Link to={`/results/${a.id}`} className="flex flex-wrap items-center gap-3 py-3 hover:text-cyan-glow">
                  <span className="min-w-0 flex-1 basis-40 truncate">{a.file.name}</span>
                  <ResultPill value={a.classification} />
                  <span className="text-xs text-muted-foreground">{when(a.createdAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
        <div className="space-y-6">
          <Panel title="Detector runs">
            <ul className="space-y-3 text-sm">
              {models.map((m) => (
                <li key={m.name}>
                  {m.name}
                  <span className="block text-muted-foreground">
                    {m.ok} finished, {m.bad} failed, {m.skip} not needed
                  </span>
                </li>
              ))}
            </ul>
            <Link to="/status" className="mt-4 inline-block text-sm text-cyan-glow hover:underline">
              Service status
            </Link>
          </Panel>
          <Panel title="Open investigations">
            <ul className="space-y-2 text-sm">
              {data.cases
                .filter((c) => c.status !== 'closed' && !c.archived)
                .slice(0, 5)
                .map((c) => (
                  <li key={c.id}>
                    <Link to={`/investigations/${c.id}`} className="hover:text-cyan-glow">
                      {c.title}
                    </Link>
                  </li>
                ))}
            </ul>
            {!data.cases.some((c) => c.status !== 'closed' && !c.archived) && <p className="text-sm text-muted-foreground">None open.</p>}
          </Panel>
        </div>
      </div>
    </Page>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FileDown, FileJson, Printer, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { GlowButton } from '@/components/common/GlowButton';
import { bytes, clock, Empty, field, Notice, Page, Panel, TONE, when } from '@/components/common/ui';
import { AskPanel } from '@/components/evidence/AskPanel';
import { ProvenancePanel } from '@/components/evidence/ProvenancePanel';
import { AudioView, VideoTimeline } from '@/components/evidence/Timelines';
import { Viewer } from '@/components/evidence/Viewer';
import { hammingHex } from '@/lib/forensics/hash';
import { MODELS } from '@/lib/forensics/models';
import { CLASSIFICATION_LABEL, type Analysis } from '@/lib/forensics/types';
import { THRESHOLDS, trustScore } from '@/lib/forensics/verdict';
import { removeAnalysis } from '@/lib/remove';
import { buildReport, download, reportPdf } from '@/lib/report';
import { log, store, useLive } from '@/lib/store';
import { cn } from '@/lib/utils';

const stem = (a: Analysis) => `truthlens-${a.file.name.replace(/\.[^.]+$/, '').replace(/[^\w-]+/g, '-').slice(0, 40) || 'report'}`;

function Models({ a }: { a: Analysis }) {
  return (
    <Panel title="Detectors">
      <ul className="space-y-5">
        {a.models.map((m) => {
          const spec = MODELS.find((s) => s.key === m.key);
          return (
            <li key={m.key}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-medium">
                  {m.name} <span className="text-sm font-normal text-muted-foreground">{m.detects}</span>
                </p>
                <p className="tabular-nums">{m.status === 'completed' ? `${(m.score! * 100).toFixed(1)}% synthetic` : m.status === 'skipped' ? 'Not run' : 'Failed'}</p>
              </div>
              {m.status === 'completed' && (
                <div className="relative mt-2 h-2 rounded-full bg-white/10" role="img" aria-label={`Score ${(m.score! * 100).toFixed(1)} percent, thresholds at ${THRESHOLDS.low * 100} and ${THRESHOLDS.high * 100} percent`}>
                  <div className="h-full rounded-full bg-gradient-to-r from-cyan-glow to-violet-glow" style={{ width: `${m.score! * 100}%` }} />
                  {[THRESHOLDS.low, THRESHOLDS.high].map((t) => (
                    <span key={t} className="absolute -top-1 h-4 w-px bg-white/60" style={{ left: `${t * 100}%` }} />
                  ))}
                </div>
              )}
              <p className="mt-2 text-sm text-muted-foreground">{m.detail}</p>
              {m.status === 'completed' && m.caveat && !(m.weight === 'high-only' && m.score! >= THRESHOLDS.high) && <p className="mt-1 text-sm text-amber-300">Not counted: {m.caveat}.</p>}
              <details className="mt-1 text-sm text-muted-foreground">
                <summary className="cursor-pointer text-cyan-glow">About this detector</summary>
                <p className="mt-1.5 break-words">
                  <a className="underline" href={`https://huggingface.co/${m.repo}`} target="_blank" rel="noreferrer">
                    {m.repo}
                  </a>
                  , version {m.version}, {m.license} licence{m.ms ? `, took ${(m.ms / 1000).toFixed(1)} s` : ''}. {spec?.published} {spec?.weakness}
                </p>
              </details>
            </li>
          );
        })}
      </ul>
      <p className="mt-5 text-sm text-muted-foreground">
        The marks on each bar sit at {THRESHOLDS.low * 100}% and {THRESHOLDS.high * 100}%. Scores between them count as inconclusive.
      </p>
    </Panel>
  );
}

function Score({ a }: { a: Analysis }) {
  const t = trustScore(a);
  return (
    <Panel title="Trust Score">
      {t ? (
        <>
          <p className="font-display text-4xl font-semibold tabular-nums">
            {t.score}
            <span className="text-lg text-muted-foreground"> / 100</span>
          </p>
          <ul className="mt-4 space-y-1.5 text-sm">
            <li className="flex justify-between gap-4 text-muted-foreground">
              <span>Starting point</span>
              <span className="tabular-nums">50</span>
            </li>
            {t.factors.map((f) => (
              <li key={f.label} className="flex justify-between gap-4">
                <span className="text-muted-foreground">{f.label}</span>
                <span className="tabular-nums">{f.points > 0 ? `+${f.points}` : f.points}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-muted-foreground">A simple sum of the evidence above, not a measured probability. Low means more signs of manipulation.</p>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">Not enough evidence for a score. It needs a finished detector, Content Credentials or a named AI generator.</p>
      )}
    </Panel>
  );
}

function Metadata({ a }: { a: Analysis }) {
  const [q, setQ] = useState('');
  const rows = a.metadata.entries.filter((e) => `${e.group} ${e.key} ${e.value}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <Panel title="Metadata">
      <ul className="space-y-2 text-sm">
        {a.metadata.flags.map((f, i) => (
          <li key={i} className={cn('border-l-2 pl-3', f.level === 'strong' ? 'border-red-400' : f.level === 'notice' ? 'border-amber-300' : 'border-white/20 text-muted-foreground')}>
            {f.text}
          </li>
        ))}
      </ul>
      {a.metadata.entries.length > 0 && (
        <details className="mt-4">
          <summary className="cursor-pointer text-sm text-cyan-glow">All fields ({a.metadata.entries.length})</summary>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter fields" aria-label="Filter metadata" className={cn(field, 'mt-3')} />
          <dl data-lenis-prevent className="mt-3 max-h-80 overflow-y-auto text-sm">
            {rows.map((e, i) => (
              <div key={i} className="grid gap-x-4 border-b border-white/5 py-2 sm:grid-cols-[180px_1fr]">
                <dt className="break-words text-muted-foreground">
                  {e.group}: {e.key}
                </dt>
                <dd className="whitespace-pre-wrap break-words">{e.value}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}
    </Panel>
  );
}

function AddToCase({ a }: { a: Analysis }) {
  const { data: cases = [] } = useLive(() => store.investigations());
  const go = useNavigate();
  const inCases = cases.filter((c) => c.analysisIds.includes(a.id));
  const event = { type: 'evidence' as const, text: `Added ${a.file.name} as evidence`, analysisId: a.id, sha256: a.file.sha256 };
  async function add(v: string) {
    if (!v) return;
    try {
      const id = v === 'new' ? (await store.createInvestigation(`Case: ${a.file.name}`)).id : v;
      await store.updateInvestigation(id, (c) => ({ analysisIds: [...new Set([...c.analysisIds, a.id])] }), event);
      if (v === 'new') go(`/investigations/${id}`);
      else toast.success('Added to the investigation');
    } catch (e) {
      toast.error(String(e instanceof Error ? e.message : e));
    }
  }
  return (
    <Panel title="Investigation">
      {inCases.map((c) => (
        <Link key={c.id} to={`/investigations/${c.id}`} className="mb-2 block text-sm text-cyan-glow hover:underline">
          {c.title}
        </Link>
      ))}
      <select aria-label="Add to an investigation" className={field} value="" onChange={(e) => add(e.target.value)}>
        <option value="">Add to an investigation</option>
        <option value="new">New investigation</option>
        {cases
          .filter((c) => !c.archived && !c.analysisIds.includes(a.id))
          .map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
      </select>
    </Panel>
  );
}

function Similar({ a }: { a: Analysis }) {
  const { data = [] } = useLive(() => store.analyses());
  const found = useMemo(
    () =>
      data
        .filter((b) => b.id !== a.id)
        .map((b) => ({ b, d: a.file.dhash && b.file.dhash ? hammingHex(a.file.dhash, b.file.dhash) : 99, same: b.file.sha256 === a.file.sha256 }))
        .filter((x) => x.same || x.d <= 10)
        .sort((x, y) => Number(y.same) - Number(x.same) || x.d - y.d)
        .slice(0, 5),
    [data, a],
  );
  if (!found.length) return null;
  return (
    <Panel title="Similar files you analysed">
      <ul className="space-y-3">
        {found.map(({ b, d, same }) => (
          <li key={b.id}>
            <Link to={`/results/${b.id}`} className="flex items-center gap-3 text-sm hover:text-cyan-glow">
              {b.thumb && <img src={b.thumb} alt="" className="h-12 w-12 rounded-lg object-cover" />}
              <span className="min-w-0">
                <span className="block truncate">{b.file.name}</span>
                <span className="text-muted-foreground">{same ? 'Exact copy' : `Looks alike (${d} of 64 bits differ)`}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function ResultPage() {
  const { id = '' } = useParams();
  const go = useNavigate();
  const { data: a, error } = useLive(() => store.analysis(id), [id]);
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    let u: string | null = null;
    let live = true;
    store
      .original(id)
      .then((b) => {
        if (b && live) setUrl((u = URL.createObjectURL(b)));
      })
      .catch(() => undefined);
    return () => {
      live = false;
      if (u) URL.revokeObjectURL(u);
      setUrl(null);
    };
  }, [id]);

  if (error) return <Page title="Result"><Notice tone="error">{error}</Notice></Page>;
  if (a === undefined) return <Page title="Result"><p role="status">Loading</p></Page>;
  if (a === null)
    return (
      <Page title="Result not found">
        <Empty title="This result is not in this browser" action={<GlowButton asChild><Link to="/results">All results</Link></GlowButton>}>
          Results are private to the browser that made them. It may have been deleted, or created on another device.
        </Empty>
      </Page>
    );

  async function exportAs(type: 'pdf' | 'json') {
    if (!a) return;
    setBusy(true);
    try {
      const r = await buildReport([a]);
      if (type === 'pdf') download(`${stem(a)}.pdf`, await reportPdf(r, [a]));
      else download(`${stem(a)}.json`, JSON.stringify(r, null, 2));
      await log({ type: 'report', text: `Created ${r.content.reportId} for ${a.file.name}`, analysisId: a.id, sha256: r.contentHash });
      if (r.seal.status === 'unsealed') toast.message('Report saved without a verification ID', { description: r.seal.reason });
      else toast.success('Report saved');
    } catch (e) {
      toast.error(`The report could not be created: ${e instanceof Error ? e.message : e}`);
    }
    setBusy(false);
  }

  const tone = TONE[a.classification];
  return (
    <Page
      title={a.file.name}
      back={{ to: '/results', label: 'Results' }}
      actions={
        <div className="no-print flex flex-wrap gap-2">
          <GlowButton size="sm" disabled={busy} onClick={() => exportAs('pdf')}>
            <FileDown className="h-4 w-4" /> {busy ? 'Preparing' : 'PDF report'}
          </GlowButton>
          <GlowButton size="sm" variant="outline" disabled={busy} onClick={() => exportAs('json')}>
            <FileJson className="h-4 w-4" /> JSON
          </GlowButton>
          <GlowButton size="sm" variant="outline" onClick={() => print()}>
            <Printer className="h-4 w-4" /> Print
          </GlowButton>
          <GlowButton
            size="sm"
            variant="danger"
            onBlur={() => setConfirming(false)}
            onClick={() => {
              if (!confirming) return setConfirming(true);
              removeAnalysis(a.id).then(
                () => {
                  toast.success('Result deleted');
                  go('/results');
                },
                (e) => toast.error(e.message),
              );
            }}
          >
            <Trash2 className="h-4 w-4" /> {confirming ? 'Delete for good?' : 'Delete'}
          </GlowButton>
        </div>
      }
    >
      <section className={cn('mb-6 flex flex-col gap-6 rounded-3xl border p-6 sm:flex-row sm:items-start sm:p-8', tone.bg)}>
        <tone.Icon className={cn('h-12 w-12 shrink-0', tone.text)} aria-hidden />
        <div className="min-w-0">
          <h2 className={cn('font-display text-2xl font-semibold sm:text-3xl', tone.text)}>{CLASSIFICATION_LABEL[a.classification]}</h2>
          <ul className="mt-3 space-y-1.5 leading-relaxed">
            {a.reasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      </section>
      {a.warnings.map((w) => (
        <Notice key={w} tone="warn" className="mb-6">
          {w}
        </Notice>
      ))}
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-6">
          {a.kind === 'image' && <Viewer a={a} originalUrl={url} />}
          {a.kind === 'video' && <VideoTimeline a={a} url={url} />}
          {a.waveform && <AudioView a={a} url={url} />}
          <Models a={a} />
          <ProvenancePanel p={a.provenance} />
          <Metadata a={a} />
          <Panel title="Measurements">
            <dl className="divide-y divide-white/10">
              {a.measurements.map((m) => (
                <div key={m.key} className="grid gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[220px_1fr] sm:gap-4">
                  <dt className="text-sm">
                    {m.label}
                    <span className="block font-display text-lg font-semibold tabular-nums">{m.value}</span>
                  </dt>
                  <dd className="text-sm leading-relaxed text-muted-foreground">{m.explanation}</dd>
                </div>
              ))}
            </dl>
          </Panel>
          <div className="no-print">
            <AskPanel analysis={a} />
          </div>
        </div>
        <aside className="min-w-0 space-y-6">
          <Score a={a} />
          <Panel title="Media DNA">
            <dl className="space-y-3 text-sm">
              {(
                [
                  ['Type', a.file.detectedType],
                  ['Size', bytes(a.file.size)],
                  a.file.width && ['Dimensions', `${a.file.width} × ${a.file.height}`],
                  a.file.duration && ['Duration', clock(a.file.duration)],
                  a.faces !== null && ['Faces found', String(a.faces)],
                  ['SHA-256', a.file.sha256],
                  a.file.dhash && ['Visual hash', a.file.dhash],
                  ['Analysed', when(a.createdAt)],
                  ['Engine', a.engine],
                ] as (false | 0 | '' | undefined | [string, string])[]
              )
                .filter((r): r is [string, string] => !!r)
                .map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="break-all">{v}</dd>
                  </div>
                ))}
            </dl>
          </Panel>
          <div className="no-print">
            <AddToCase a={a} />
          </div>
          <Similar a={a} />
          <Panel title="What to do next">
            <ul className="space-y-2.5 text-sm leading-relaxed text-muted-foreground">
              {a.nextSteps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </Panel>
          <Panel title="Limits of this result">
            <ul className="space-y-2.5 text-sm leading-relaxed text-muted-foreground">
              {a.limitations.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </Panel>
        </aside>
      </div>
    </Page>
  );
}

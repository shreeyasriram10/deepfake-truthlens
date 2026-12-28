import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CircleAlert, CircleCheck, LoaderCircle, RotateCcw } from 'lucide-react';
import { DropZone } from '@/components/common/DropZone';
import { GlowButton } from '@/components/common/GlowButton';
import { bytes, field, Notice, Page, Panel, ResultPill } from '@/components/common/ui';
import { analyzeFile, type Stage } from '@/lib/forensics/analyze';
import { MODELS } from '@/lib/forensics/models';
import type { Analysis } from '@/lib/forensics/types';
import { takeHandOff } from '@/lib/handoff';
import { log, store, useLive } from '@/lib/store';

interface Job {
  key: string;
  file: File;
  state: 'waiting' | 'running' | 'done' | 'failed';
  stage?: Stage;
  result?: Analysis;
  duplicateOf?: Analysis;
  error?: string;
}

const SAMPLES = [
  { file: 'signed-photo.jpg', label: 'Signed photo', note: 'Has intact Content Credentials' },
  { file: 'tampered-photo.jpg', label: 'Tampered photo', note: 'Changed after it was signed' },
  { file: 'earth-apollo17.jpg', label: 'Apollo 17 photo', note: 'A genuine but very small NASA picture' },
];

async function fetchMedia(url: string): Promise<File> {
  const u = new URL(url, location.href);
  if (!/^https?:$/.test(u.protocol)) throw new Error('Use a web address that starts with https://');
  const r = await fetch(u).catch(() => {
    throw new Error('That site does not let other pages load its files. Download the file, then choose it here.');
  });
  if (!r.ok) throw new Error(`The file could not be downloaded (HTTP ${r.status}).`);
  const b = await r.blob();
  return new File([b], decodeURIComponent(u.pathname.split('/').pop() || 'download'), { type: b.type });
}

export function AnalyzePage() {
  const { data: settings } = useLive(() => store.settings());
  const [jobs, setJobs] = useState<Job[]>([]);
  const [url, setUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loadingUrl, setLoadingUrl] = useState(false);
  const [params, setParams] = useSearchParams();
  const caseId = params.get('case');
  const { data: target } = useLive(async () => (caseId ? store.investigation(caseId) : null), [caseId]);
  const running = useRef(false);
  const took = useRef(false);

  const patch = useCallback((key: string, p: Partial<Job>) => setJobs((js) => js.map((j) => (j.key === key ? { ...j, ...p } : j))), []);
  const add = useCallback((files: File[]) => {
    setError(null);
    setJobs((js) => [...js, ...files.slice(0, 20).map((file) => ({ key: crypto.randomUUID(), file, state: 'waiting' as const }))]);
    if (files.length > 20) setError('Only the first 20 files were added. Run the rest as a second batch.');
  }, []);

  const loadUrl = useCallback(
    async (u: string) => {
      setLoadingUrl(true);
      setError(null);
      try {
        add([await fetchMedia(u)]);
        setUrl('');
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      }
      setLoadingUrl(false);
    },
    [add],
  );

  useEffect(() => {
    if (took.current) return;
    took.current = true;
    const waiting = takeHandOff();
    if (waiting.length) add(waiting);
    // A link can suggest an address, but the person still has to press Load.
    const src = params.get('src');
    if (src) {
      setUrl(src);
      params.delete('src');
      setParams(params, { replace: true });
    }
  }, [add, params, setParams]);

  // Files run one at a time, because each one can use most of the browser's memory.
  useEffect(() => {
    const next = jobs.find((j) => j.state === 'waiting');
    if (!next || running.current || !settings?.consented) return;
    running.current = true;
    patch(next.key, { state: 'running', stage: { label: 'Starting' } });
    analyzeFile(next.file, { runModels: settings.runModels, onStage: (stage) => patch(next.key, { stage }) })
      .then(async (result) => {
        const duplicateOf = (await store.analyses()).find((a) => a.file.sha256 === result.file.sha256);
        await store.saveAnalysis(result, settings.keepOriginals && next.file.size < 50 * 1048576 ? next.file : undefined);
        if (caseId) await store.updateInvestigation(caseId, (c) => ({ analysisIds: [...new Set([...c.analysisIds, result.id])] }), { type: 'evidence', text: `Added ${result.file.name} as evidence`, analysisId: result.id, sha256: result.file.sha256 });
        running.current = false;
        patch(next.key, { state: 'done', result, duplicateOf });
      })
      .catch(async (e) => {
        const m = e instanceof Error ? e.message : String(e);
        await log({ type: 'analysis', text: `Could not analyse ${next.file.name}: ${m}`, failed: true }).catch(() => undefined);
        running.current = false;
        patch(next.key, { state: 'failed', error: m });
      });
  }, [jobs, settings, patch, caseId]);

  const total = MODELS.reduce((a, m) => a + m.sizeMB, 0);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (url.trim()) loadUrl(url.trim());
  };

  return (
    <Page title="Analyze media" intro="Checks run in this browser tab. Your file is not uploaded." back={target ? { to: `/investigations/${target.id}`, label: target.title } : undefined}>
      {target && <Notice className="mb-6">Files you analyse here are added to {target.ref} as evidence.</Notice>}
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-6">
          {settings && !settings.consented ? (
            <Panel title="Before you start">
              <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
                <li>Only analyse media you have the right to use. Be careful with intimate or private images of other people.</li>
                <li>Files, results and thumbnails are saved in this browser. Anyone who uses this browser profile can open them.</li>
                <li>Results can be wrong in both directions. They are not proof.</li>
              </ul>
              {jobs.length > 0 && <p className="mt-4 text-sm">{jobs.length === 1 ? 'Your file is ready' : `${jobs.length} files are ready`} and will start when you agree.</p>}
              <GlowButton className="mt-5" onClick={() => store.saveSettings({ consented: true })}>
                I understand, continue
              </GlowButton>
            </Panel>
          ) : (
            <DropZone multiple onFiles={add} label="Choose or drop files" hint="JPEG, PNG, WebP, GIF, AVIF, MP4, WebM, MOV, WAV, MP3, M4A, OGG or FLAC" />
          )}
          {error && <Notice tone="error">{error}</Notice>}
          {jobs.length > 0 && (
            <ul className="space-y-3" aria-live="polite">
              {jobs.map((j) => (
                <li key={j.key} className="glass rounded-2xl p-4">
                  <div className="flex flex-wrap items-center gap-3">
                    {j.state === 'running' && <LoaderCircle className="h-5 w-5 shrink-0 animate-spin text-cyan-glow" aria-hidden />}
                    {j.state === 'done' && <CircleCheck className="h-5 w-5 shrink-0 text-emerald-300" aria-hidden />}
                    {j.state === 'failed' && <CircleAlert className="h-5 w-5 shrink-0 text-red-300" aria-hidden />}
                    <div className="min-w-0 flex-1 basis-40">
                      <p className="truncate font-medium">{j.file.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {j.state === 'waiting' && (settings?.consented ? `Waiting · ${bytes(j.file.size)}` : bytes(j.file.size))}
                        {j.state === 'running' && j.stage?.label}
                        {j.state === 'done' && `Finished in ${(j.result!.durationMs / 1000).toFixed(1)} s`}
                        {j.state === 'failed' && j.error}
                      </p>
                    </div>
                    {j.result && <ResultPill value={j.result.classification} />}
                    {j.result && (
                      <GlowButton size="sm" asChild>
                        <Link to={`/results/${j.result.id}`}>View result</Link>
                      </GlowButton>
                    )}
                    {j.state === 'failed' && (
                      <GlowButton size="sm" variant="outline" onClick={() => patch(j.key, { state: 'waiting', error: undefined })}>
                        <RotateCcw className="h-4 w-4" /> Try again
                      </GlowButton>
                    )}
                  </div>
                  {j.state === 'running' && j.stage?.fraction !== undefined && <progress className="mt-3 h-1.5 w-full overflow-hidden rounded-full accent-cyan-400" value={j.stage.fraction} max={1} aria-label={j.stage.label} />}
                  {j.duplicateOf && (
                    <p className="mt-3 text-sm text-amber-300">
                      You analysed this exact file before.{' '}
                      <Link className="underline" to={`/results/${j.duplicateOf.id}`}>
                        See the earlier result
                      </Link>
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
        <aside className="min-w-0 space-y-6">
          <Panel title="Options">
            <label className="flex items-start gap-3 text-sm">
              <input type="checkbox" className="mt-1 accent-cyan-400" checked={settings?.runModels ?? true} onChange={(e) => store.saveSettings({ runModels: e.target.checked })} />
              <span>
                Run AI detectors
                <span className="block text-muted-foreground">Downloads up to {total} MB from Hugging Face the first time. Your browser then reuses them.</span>
              </span>
            </label>
            <label className="mt-4 flex items-start gap-3 text-sm">
              <input type="checkbox" className="mt-1 accent-cyan-400" checked={settings?.keepOriginals ?? true} onChange={(e) => store.saveSettings({ keepOriginals: e.target.checked })} />
              <span>
                Keep a copy in this browser
                <span className="block text-muted-foreground">Lets you replay files under 50 MB on the results page.</span>
              </span>
            </label>
          </Panel>
          <Panel title="Load from the web">
            <form onSubmit={submit} className="space-y-3">
              <input type="url" required value={url} onChange={(e) => setUrl(e.target.value)} aria-label="Media address" placeholder="https://…" className={field} />
              <GlowButton type="submit" size="sm" variant="outline" disabled={loadingUrl}>
                {loadingUrl ? 'Loading' : 'Load'}
              </GlowButton>
            </form>
            <p className="mt-4 text-sm text-muted-foreground">Or try a sample:</p>
            <ul className="mt-2 space-y-1">
              {SAMPLES.map((s) => (
                <li key={s.file}>
                  <button type="button" disabled={loadingUrl} onClick={() => loadUrl(`/samples/${s.file}`)} className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-white/5">
                    <span className="text-cyan-glow">{s.label}</span>
                    <span className="block text-xs text-muted-foreground">{s.note}</span>
                  </button>
                </li>
              ))}
            </ul>
          </Panel>
        </aside>
      </div>
    </Page>
  );
}

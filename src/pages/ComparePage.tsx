import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { DropZone } from '@/components/common/DropZone';
import { GlowButton } from '@/components/common/GlowButton';
import { bytes, clock, Notice, Page, Panel } from '@/components/common/ui';
import { compareFiles, type Comparison } from '@/lib/compare';
import { download } from '@/lib/report';
import { log } from '@/lib/store';
import { cn } from '@/lib/utils';

type Mode = 'slider' | 'side' | 'diff';

function ImageCompare({ c }: { c: Comparison }) {
  const [mode, setMode] = useState<Mode>('slider');
  const [x, setX] = useState(50);
  const [zoom, setZoom] = useState(1);
  const [at, setAt] = useState({ x: 50, y: 50 });
  const drag = useRef(false);
  const style = { transform: `scale(${zoom})`, transformOrigin: `${at.x}% ${at.y}%` };
  const aim = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100));
    if (zoom > 1) setAt({ x: px, y: Math.max(0, Math.min(100, ((e.clientY - r.top) / r.height) * 100)) });
    if (mode === 'slider' && drag.current) setX(px);
  };
  const boxes = c.regions.map((r, i) => <span key={i} aria-hidden className="absolute border-2 border-amber-300" style={{ left: `${r.x * 100}%`, top: `${r.y * 100}%`, width: `${r.w * 100}%`, height: `${r.h * 100}%` }} />);
  const frame = 'relative overflow-hidden rounded-xl bg-black/50';
  return (
    <Panel>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {([['slider', 'Slider'], ['side', 'Side by side'], ['diff', 'Differences']] as [Mode, string][]).map(([k, l]) => (
          <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)} className={cn('rounded-full px-3.5 py-1.5 text-sm', mode === k ? 'bg-sky-600 text-white' : 'border border-white/15 text-muted-foreground')}>
            {l}
          </button>
        ))}
        <label className="ml-auto flex items-center gap-3 text-sm">
          Zoom {zoom}×
          <input type="range" min={1} max={8} step={0.5} value={zoom} onChange={(e) => setZoom(+e.target.value)} className="accent-cyan-400" />
        </label>
      </div>
      {mode === 'side' ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[c.a, c.b].map((s, i) => (
            <div key={i} className={frame} onPointerMove={aim}>
              <img src={s.url} alt={s.name} style={style} className="block w-full" />
            </div>
          ))}
        </div>
      ) : (
        <div
          className={cn(frame, 'mx-auto w-fit touch-none select-none')}
          onPointerMove={aim}
          onPointerDown={(e) => {
            drag.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            aim(e);
          }}
          onPointerUp={() => (drag.current = false)}
        >
          <div className="relative" style={style}>
            <img src={mode === 'diff' ? c.diffUrl : c.b.url} alt={mode === 'diff' ? 'Difference map' : c.b.name} draggable={false} className="block max-h-[65vh] max-w-full" />
            {mode === 'diff' && boxes}
          </div>
          {mode === 'slider' && (
            <>
              <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - x}% 0 0)` }}>
                <img src={c.a.url} alt={c.a.name} draggable={false} style={style} className="h-full w-full" />
              </div>
              <span aria-hidden className="pointer-events-none absolute inset-y-0 w-0.5 bg-cyan-neon" style={{ left: `${x}%` }} />
            </>
          )}
        </div>
      )}
      {mode === 'slider' && <input type="range" min={0} max={100} value={x} onChange={(e) => setX(+e.target.value)} aria-label="Slider position" className="mt-4 w-full accent-cyan-400" />}
      <p className="mt-3 text-sm text-muted-foreground">
        {mode === 'slider' && `Left of the line: ${c.a.name}. Right: ${c.b.name}.`}
        {mode === 'side' && 'Both pictures zoom to the same point as you move the pointer.'}
        {mode === 'diff' && (c.regions.length ? 'Brighter means a larger change. Boxes mark where changes cluster.' : 'Brighter means a larger change. No cluster of changes stands out.')}
      </p>
    </Panel>
  );
}

export function ComparePage() {
  const [files, setFiles] = useState<(File | null)[]>([null, null]);
  const [c, setC] = useState<Comparison | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const last = useRef<Comparison | null>(null);
  const drop = () => {
    if (last.current) [last.current.a.url, last.current.b.url].forEach((u) => URL.revokeObjectURL(u));
    last.current = null;
  };
  useEffect(() => drop, []);

  const pick = (i: number) => (f: File[]) => {
    const n = [...files];
    if (f.length > 1) [n[0], n[1]] = f;
    else n[i] = f[0];
    setFiles(n);
    setC(null);
    setError(null);
  };
  async function run() {
    setBusy(true);
    setError(null);
    drop();
    try {
      const r = await compareFiles(files[0]!, files[1]!);
      last.current = r;
      setC(r);
      await log({ type: 'compare', text: `Compared ${r.a.name} with ${r.b.name}` });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
    setBusy(false);
  }
  function save() {
    if (!c) return;
    const strip = ({ url: _url, ...s }: Comparison['a']) => s;
    download('truthlens-comparison.json', JSON.stringify({ format: 'truthlens-comparison/1', createdAt: new Date().toISOString(), kind: c.kind, identical: c.identical, first: strip(c.a), second: strip(c.b), facts: c.facts, changedRegions: c.regions, metadataDifferences: c.metadata, frames: c.frames.map(({ t, distance }) => ({ t, distance })), notes: c.notes }, null, 2));
    toast.success('Comparison saved');
  }

  return (
    <Page title="Compare two files" intro="Put a suspect copy next to an original to see what changed. Works for two images, two videos or two recordings." actions={c && <GlowButton size="sm" variant="outline" onClick={save}>Save comparison</GlowButton>}>
      <div className="grid gap-4 sm:grid-cols-2">
        {[0, 1].map((i) => (
          <DropZone key={i} compact multiple onFiles={pick(i)} label={files[i]?.name ?? (i ? 'Second file' : 'First file')} hint={files[i] ? bytes(files[i]!.size) : i ? 'The copy you want to check' : 'The original, if you have it'} />
        ))}
      </div>
      <div className="my-6 flex justify-center">
        <GlowButton disabled={!files[0] || !files[1] || busy} onClick={run}>
          {busy ? 'Comparing' : 'Compare'}
        </GlowButton>
      </div>
      {error && <Notice tone="error">{error}</Notice>}
      {c && (
        <div className="space-y-6">
          <Notice tone={c.identical ? 'info' : 'warn'}>{c.identical ? 'These files are identical, byte for byte. Their SHA-256 hashes match.' : 'These files are different. Their SHA-256 hashes do not match.'}</Notice>
          {c.notes.map((n) => (
            <Notice key={n} tone="warn">
              {n}
            </Notice>
          ))}
          {c.kind === 'image' && <ImageCompare c={c} />}
          {c.kind === 'video' && (
            <Panel title="Frames at the same time">
              <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {c.frames.map((f) => (
                  <li key={f.t} className={cn('overflow-hidden rounded-xl border', f.distance > 10 ? 'border-amber-300/70' : 'border-white/10')}>
                    <img src={f.a} alt={`First video at ${clock(f.t)}`} className="w-full" />
                    <img src={f.b} alt={`Second video at ${clock(f.t)}`} className="w-full" />
                    <p className="px-2 py-1.5 text-xs text-muted-foreground">
                      {clock(f.t)} · {f.distance > 10 ? 'Different' : f.distance > 4 ? 'Slightly different' : 'Match'}
                    </p>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
          {c.spectra && (
            <Panel title="Spectrograms">
              {([['a', c.a], ['b', c.b]] as const).map(([k, s]) => (
                <figure key={k} className="mb-5 last:mb-0">
                  <figcaption className="mb-2 truncate text-sm">{s.name}</figcaption>
                  <audio src={s.url} controls className="mb-2 w-full" />
                  <img src={c.spectra![k]} alt={`Spectrogram of ${s.name}`} className="h-36 w-full rounded-xl" />
                </figure>
              ))}
            </Panel>
          )}
          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Measurements">
              <dl className="space-y-4 text-sm">
                {c.facts.map((f) => (
                  <div key={f.label}>
                    <dt className="text-muted-foreground">{f.label}</dt>
                    <dd className="font-display text-lg font-semibold">{f.value}</dd>
                    {f.note && <dd className="text-muted-foreground">{f.note}</dd>}
                  </div>
                ))}
              </dl>
            </Panel>
            <Panel title="Files">
              <div className="overflow-x-auto">
                <table className="w-full table-fixed text-left text-sm">
                  <thead>
                    <tr>
                      <th className="w-24 py-2 font-normal text-muted-foreground" />
                      <th className="truncate py-2 pr-3 font-medium">{c.a.name}</th>
                      <th className="truncate py-2 font-medium">{c.b.name}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(
                      [
                        ['Type', c.a.type, c.b.type],
                        ['Size', bytes(c.a.size), bytes(c.b.size)],
                        ['Dimensions', c.a.dims, c.b.dims],
                        ['SHA-256', c.a.sha256, c.b.sha256],
                      ] as const
                    ).map(([k, x, y]) => (
                      <tr key={k} className="border-t border-white/10 align-top">
                        <th className="py-2 pr-2 font-normal text-muted-foreground">{k}</th>
                        <td className="break-all py-2 pr-3">{x}</td>
                        <td className={cn('break-all py-2', x !== y && 'text-amber-300')}>{y}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          </div>
          {c.kind === 'image' && (
            <Panel title="Metadata differences">
              {c.metadata.length ? (
                <dl data-lenis-prevent className="max-h-96 divide-y divide-white/10 overflow-y-auto text-sm">
                  {c.metadata.map((m) => (
                    <div key={m.key} className="grid gap-1 py-2 sm:grid-cols-3 sm:gap-4">
                      <dt className="break-words text-muted-foreground">{m.key}</dt>
                      <dd className="break-words">{m.a}</dd>
                      <dd className="break-words text-amber-300">{m.b}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="text-sm text-muted-foreground">No metadata fields differ.</p>
              )}
            </Panel>
          )}
        </div>
      )}
    </Page>
  );
}

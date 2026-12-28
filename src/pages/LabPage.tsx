import { useState } from 'react';
import { DropZone } from '@/components/common/DropZone';
import { GlowButton } from '@/components/common/GlowButton';
import { field, Notice, Page, Panel } from '@/components/common/ui';
import { metrics, type Labelled } from '@/lib/benchmark';
import { validateUpload } from '@/lib/forensics/filetype';
import { drawScaled, makeCanvas } from '@/lib/forensics/image';
import { modelByKey, runModel } from '@/lib/forensics/models';
import { THRESHOLDS } from '@/lib/forensics/verdict';
import { download, toCsv } from '@/lib/report';

const spec = modelByKey('community-forensics');
const pct = (n: number | null) => (n === null ? 'n/a' : `${(n * 100).toFixed(1)}%`);
const input = (c: HTMLCanvasElement) => {
  const d = c.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, c.width, c.height);
  return { type: 'image' as const, data: d.data, width: d.width, height: d.height };
};
async function toCanvas(f: Blob) {
  const b = await createImageBitmap(f);
  const { canvas } = drawScaled(b, b.width, b.height, 1600);
  b.close();
  return canvas;
}

async function variants(src: HTMLCanvasElement) {
  const jpeg = async (q: number) => {
    const b = await new Promise<Blob>((r, x) => src.toBlob((v) => (v ? r(v) : x(new Error('JPEG encoding failed'))), 'image/jpeg', q));
    return toCanvas(b);
  };
  const change = (fn: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, w = src.width, h = src.height) => {
    const { canvas, ctx } = makeCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
    fn(ctx, canvas.width, canvas.height);
    return canvas;
  };
  return [
    ['Unchanged', src],
    ['JPEG quality 80', await jpeg(0.8)],
    ['JPEG quality 40', await jpeg(0.4)],
    ['Half size', change((c, w, h) => c.drawImage(src, 0, 0, w, h), src.width / 2, src.height / 2)],
    ['Slight blur', change((c) => ((c.filter = 'blur(1.5px)'), c.drawImage(src, 0, 0)))],
    ['Brighter', change((c) => ((c.filter = 'brightness(1.25)'), c.drawImage(src, 0, 0)))],
    ['Mirrored', change((c, w) => (c.translate(w, 0), c.scale(-1, 1), c.drawImage(src, 0, 0)))],
    ['Centre crop, 80%', change((c, w, h) => c.drawImage(src, src.width * 0.1, src.height * 0.1, src.width * 0.8, src.height * 0.8, 0, 0, w, h), src.width * 0.8, src.height * 0.8)],
  ] as [string, HTMLCanvasElement][];
}

export function LabPage() {
  const [real, setReal] = useState<File[]>([]);
  const [fake, setFake] = useState<File[]>([]);
  const [rows, setRows] = useState<(Labelled & { name: string })[]>([]);
  const [cut, setCut] = useState(THRESHOLDS.high);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [robust, setRobust] = useState<{ name: string; score: number }[]>([]);
  const onStage = (p: { loaded: number; total: number }) => p.total > 1 && setBusy(`Downloading the detector: ${Math.round((p.loaded / p.total) * 100)}%`);

  async function bench() {
    setError(null);
    setRows([]);
    const out: (Labelled & { name: string })[] = [];
    const skipped: string[] = [];
    const all = [...real.map((f) => ({ f, fake: false })), ...fake.map((f) => ({ f, fake: true }))];
    try {
      for (const [i, x] of all.entries()) {
        setBusy(`Scoring ${i + 1} of ${all.length}`);
        let c: HTMLCanvasElement;
        try {
          if ((await validateUpload(x.f)).kind !== 'image') throw new Error();
          c = await toCanvas(x.f);
        } catch {
          skipped.push(x.f.name);
          continue;
        }
        const [score] = await runModel(spec, [input(c)], onStage);
        out.push({ name: x.f.name, fake: x.fake, score });
        setRows([...out]);
      }
      if (skipped.length) setError(`Left out because they are not readable images: ${skipped.join(', ')}`);
    } catch (e) {
      setError(`The detector could not run: ${e instanceof Error ? e.message : e}`);
    }
    setBusy(null);
  }
  async function stress(f: File) {
    setError(null);
    setRobust([]);
    setBusy('Preparing copies');
    try {
      if ((await validateUpload(f)).kind !== 'image') throw new Error('choose an image');
      const v = await variants(await toCanvas(f));
      setBusy(`Scoring ${v.length} copies`);
      const s = await runModel(spec, v.map(([, c]) => input(c)), onStage);
      setRobust(v.map(([name], i) => ({ name, score: s[i] })));
    } catch (e) {
      setError(`The test could not run: ${e instanceof Error ? e.message : e}`);
    }
    setBusy(null);
  }
  const m = rows.length ? metrics(rows, cut) : null;
  const spread = robust.length ? Math.max(...robust.map((r) => r.score)) - Math.min(...robust.map((r) => r.score)) : 0;

  return (
    <Page title="Model lab" intro={`Measure how well ${spec.name} works on your own labelled images, and how easily its score moves. Everything runs in your browser.`}>
      {error && (
        <Notice tone="error" className="mb-6">
          {error}
        </Notice>
      )}
      <p role="status" className={busy ? 'mb-6 text-sm text-cyan-glow' : 'sr-only'}>
        {busy ?? ''}
      </p>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Accuracy on your images">
          <div className="grid gap-4 sm:grid-cols-2">
            <DropZone compact multiple accept="image/*" disabled={!!busy} onFiles={setReal} label={real.length ? `${real.length} real` : 'Real photos'} />
            <DropZone compact multiple accept="image/*" disabled={!!busy} onFiles={setFake} label={fake.length ? `${fake.length} generated` : 'AI-generated images'} />
          </div>
          <GlowButton className="mt-4" disabled={!!busy || !(real.length + fake.length)} onClick={bench}>
            Run the test
          </GlowButton>
          {m && (
            <div className="mt-6">
              <label className="block text-sm">
                Count as synthetic from {Math.round(cut * 100)}%
                <input type="range" min={0.05} max={0.95} step={0.05} value={cut} onChange={(e) => setCut(+e.target.value)} className="mt-2 w-full accent-cyan-400" />
              </label>
              <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
                {(
                  [
                    ['Precision', pct(m.precision)],
                    ['Recall', pct(m.recall)],
                    ['F1', pct(m.f1)],
                    ['False positive rate', pct(m.falsePositiveRate)],
                    ['Real flagged', `${m.fp} of ${m.fp + m.tn}`],
                    ['Generated missed', `${m.fn} of ${m.fn + m.tp}`],
                  ] as const
                ).map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-sm text-muted-foreground">{k}</dt>
                    <dd className="font-display text-xl font-semibold tabular-nums">{v}</dd>
                  </div>
                ))}
              </dl>
              {rows.length < 100 && <p className="mt-4 text-sm text-amber-300">Only {rows.length} images. Figures from a set this small can be far off.</p>}
              <GlowButton size="sm" variant="outline" className="mt-4" onClick={() => download('truthlens-benchmark.csv', toCsv([['file', 'label', 'score'], ...rows.map((r) => [r.name, r.fake ? 'generated' : 'real', r.score.toFixed(5)])]), 'text/csv')}>
                Export scores
              </GlowButton>
            </div>
          )}
        </Panel>
        <Panel title="How stable is the score?">
          <p className="mb-4 text-sm text-muted-foreground">Scores one image and seven everyday changes to it. A large spread means a repost alone could change the result.</p>
          <DropZone compact accept="image/*" disabled={!!busy} onFiles={([f]) => stress(f)} label="Choose one image" />
          {robust.length > 0 && (
            <>
              <ul className="mt-6 space-y-3 text-sm">
                {robust.map((r) => (
                  <li key={r.name}>
                    <span className="flex justify-between">
                      <span>{r.name}</span>
                      <span className="tabular-nums">{pct(r.score)}</span>
                    </span>
                    <span className="mt-1 block h-2 rounded-full bg-white/10">
                      <span className="block h-full rounded-full bg-cyan-glow" style={{ width: `${r.score * 100}%` }} />
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-sm">The score moved by up to {(spread * 100).toFixed(1)} percentage points.</p>
            </>
          )}
        </Panel>
      </div>
      <p className={`${field} mt-6 border-white/10 text-muted-foreground`}>
        Published by the model’s authors: {spec.published} {spec.weakness}
      </p>
    </Page>
  );
}

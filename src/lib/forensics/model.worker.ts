/// <reference lib="webworker" />
import * as ort from 'onnxruntime-web/wasm';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Report = (p: { model: string; loaded: number; total: number }) => void;
type Runner = (input: any) => Promise<number>;
const cache = new Map<string, Promise<Runner>>();

const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));

/** Download once with real progress, then reuse the browser's copy. The address is pinned to a revision. */
async function fetchModel(url: string, spec: any, report: Report): Promise<Uint8Array> {
  const box = await caches.open('truthlens-models').catch(() => null);
  const hit = await box?.match(url);
  if (hit) return new Uint8Array(await hit.arrayBuffer());
  const r = await fetch(url);
  if (!r.ok || !r.body) throw new Error(`Failed to fetch the model (HTTP ${r.status})`);
  const total = Number(r.headers.get('content-length')) || spec.sizeMB * 1e6;
  const parts: Uint8Array[] = [];
  let loaded = 0;
  const reader = r.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    loaded += value.length;
    report({ model: spec.name, loaded, total: Math.max(total, loaded + 1) });
  }
  const out = new Uint8Array(loaded);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  await box?.put(url, new Response(out)).catch(() => undefined);
  return out;
}

/** A plain ONNX file with explicit preprocessing: short side, centre crop, normalise, one logit out. */
async function loadPlain(spec: any, report: Report): Promise<Runner> {
  const { short, crop, mean, std, file } = spec.plain;
  ort.env.wasm.wasmPaths = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ort.env.versions.web}/dist/`;
  ort.env.wasm.numThreads = 1;
  const bytes = await fetchModel(`https://huggingface.co/${spec.repo}/resolve/${spec.revision}/${file}`, spec, report);
  const session = await ort.InferenceSession.create(bytes, { executionProviders: ['wasm'] });
  return async (input) => {
    const src = new OffscreenCanvas(input.width, input.height);
    src.getContext('2d')!.putImageData(new ImageData(input.data, input.width, input.height), 0, 0);
    const k = short / Math.min(input.width, input.height);
    const [w, h] = [input.width * k, input.height * k];
    const ctx = new OffscreenCanvas(crop, crop).getContext('2d', { willReadFrequently: true })!;
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, crop, crop);
    ctx.drawImage(src, (crop - w) / 2, (crop - h) / 2, w, h);
    const px = ctx.getImageData(0, 0, crop, crop).data;
    const n = crop * crop;
    const x = new Float32Array(3 * n);
    for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) x[c * n + i] = (px[i * 4 + c] / 255 - mean[c]) / std[c];
    const out = (await session.run({ [session.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, crop, crop]) }))[session.outputNames[0]];
    if (out.size !== 1) throw new Error(`Expected one output, got ${out.size}`);
    return sigmoid(Number(out.data[0]));
  };
}

/** A model with a standard Hugging Face config and named classes. */
async function loadNamed(spec: any, report: Report): Promise<Runner> {
  const { AutoModelForAudioClassification, AutoModelForImageClassification, AutoProcessor, RawImage, env } = await import('@huggingface/transformers');
  env.allowLocalModels = false;
  const progress_callback = (p: any) => {
    if (p.status === 'progress' && String(p.file).endsWith('.onnx')) report({ model: spec.name, loaded: p.loaded ?? 0, total: p.total || spec.sizeMB * 1e6 });
  };
  const Model = spec.kind === 'voice' ? AutoModelForAudioClassification : AutoModelForImageClassification;
  const [model, processor] = (await Promise.all([
    Model.from_pretrained(spec.repo, { revision: spec.revision, dtype: spec.dtype, device: 'wasm', progress_callback }),
    AutoProcessor.from_pretrained(spec.repo, { revision: spec.revision }),
  ])) as any[];
  return async (input) => {
    const prepared = input.type === 'image' ? await processor(new RawImage(input.data, input.width, input.height, 4).rgb()) : await processor(input.data);
    const logits = Array.from((await model(prepared)).logits.data as Float32Array, Number);
    const labels = model.config.id2label ?? {};
    const at = logits.findIndex((_, i) => new RegExp(spec.fakeLabel, 'i').test(labels[i] ?? ''));
    if (at < 0) throw new Error('The model does not name a synthetic class');
    const max = Math.max(...logits);
    const exp = logits.map((v) => Math.exp(v - max));
    return exp[at] / exp.reduce((a, b) => a + b, 0);
  };
}

self.onmessage = async ({ data: { id, spec, inputs } }: MessageEvent) => {
  try {
    const report: Report = (progress) => self.postMessage({ id, type: 'progress', progress });
    let run = cache.get(spec.key);
    if (!run) {
      run = spec.plain ? loadPlain(spec, report) : loadNamed(spec, report);
      cache.set(spec.key, run);
      run.catch(() => cache.delete(spec.key));
    }
    const runner = await run;
    const scores: number[] = [];
    for (const input of inputs) {
      const p = await runner(input);
      if (!Number.isFinite(p)) throw new Error('The model returned an invalid number');
      scores.push(p);
      report({ model: spec.name, loaded: 1, total: 1 });
    }
    self.postMessage({ id, type: 'done', scores });
  } catch (e) {
    self.postMessage({ id, type: 'error', message: e instanceof Error ? e.message : String(e) });
  }
};

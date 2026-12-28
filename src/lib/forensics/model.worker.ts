import { AutoModelForAudioClassification, AutoModelForImageClassification, AutoProcessor, RawImage, env } from '@huggingface/transformers';

env.allowLocalModels = false;

/* eslint-disable @typescript-eslint/no-explicit-any */
const cache = new Map<string, Promise<{ model: any; processor: any }>>();

function load(spec: any, onProgress: (p: { model: string; loaded: number; total: number }) => void) {
  let hit = cache.get(spec.key);
  if (!hit) {
    const progress_callback = (p: any) => {
      if (p.status === 'progress' && String(p.file).endsWith('.onnx')) onProgress({ model: spec.name, loaded: p.loaded ?? 0, total: p.total || spec.sizeMB * 1e6 });
    };
    const opts = { revision: spec.revision, dtype: spec.dtype, device: 'wasm' as const, progress_callback };
    const Model = spec.kind === 'voice' ? AutoModelForAudioClassification : AutoModelForImageClassification;
    hit = Promise.all([Model.from_pretrained(spec.repo, opts), AutoProcessor.from_pretrained(spec.repo, { revision: spec.revision })]).then(([model, processor]) => ({ model, processor }));
    cache.set(spec.key, hit);
    hit.catch(() => cache.delete(spec.key));
  }
  return hit;
}

function fakeProbability(logits: number[], spec: any, id2label: Record<string, string> = {}): number {
  if (spec.output === 'sigmoid') {
    if (logits.length !== 1) throw new Error(`Expected one output, got ${logits.length}`);
    return 1 / (1 + Math.exp(-logits[0]));
  }
  const max = Math.max(...logits);
  const exp = logits.map((v) => Math.exp(v - max));
  const sum = exp.reduce((a, b) => a + b, 0);
  const at = logits.findIndex((_, i) => new RegExp(spec.fakeLabel, 'i').test(id2label[i] ?? ''));
  if (at < 0) throw new Error('The model does not name a synthetic class');
  return exp[at] / sum;
}

self.onmessage = async ({ data: { id, spec, inputs } }: MessageEvent) => {
  try {
    const { model, processor } = await load(spec, (progress) => self.postMessage({ id, type: 'progress', progress }));
    const scores: number[] = [];
    for (const input of inputs) {
      const prepared = input.type === 'image' ? await processor(new RawImage(input.data, input.width, input.height, 4).rgb()) : await processor(input.data);
      const { logits } = await model(prepared);
      const p = fakeProbability(Array.from(logits.data as Float32Array), spec, model.config.id2label);
      if (!Number.isFinite(p)) throw new Error('The model returned an invalid number');
      scores.push(p);
      self.postMessage({ id, type: 'progress', progress: { model: spec.name, loaded: 1, total: 1 } });
    }
    self.postMessage({ id, type: 'done', scores });
  } catch (e) {
    self.postMessage({ id, type: 'error', message: e instanceof Error ? e.message : String(e) });
  }
};

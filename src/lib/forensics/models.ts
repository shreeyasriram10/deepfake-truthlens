import type { MediaKind, ModelResult } from './types';

export interface ModelSpec {
  key: string;
  name: string;
  repo: string;
  revision: string;
  license: string;
  kind: 'image' | 'face' | 'voice';
  dtype: 'q4' | 'fp16';
  sizeMB: number;
  detects: string;
  published: string;
  weakness: string;
  /** Set when testing showed that a low score cannot be trusted. */
  lowIsMeaningless?: string;
  /** For models with named classes: which one means synthetic. */
  fakeLabel?: RegExp;
  /** A bare ONNX file with one logit. Preprocessing: resize the short side, crop the centre, normalise. */
  plain?: { file: string; short: number; crop: number; mean: number[]; std: number[] };
}

export const MODELS: ModelSpec[] = [
  // Checked and rejected on 28 Dec 2026:
  //  - onnx-community/CommunityForensics-DeepfakeDet-ViT-ONNX: converted from faulty weights, two outputs instead of one.
  //  - buildborderless/CommunityForensics-DeepfakeDet-ViT: correct, but missed far more current generators than Detectra.
  {
    key: 'detectra',
    name: 'Detectra v3',
    repo: 'Vontra/detectra-v1',
    revision: '2bbc31161daa46932e05ee6f96e7016ee817bbde',
    license: 'MIT',
    kind: 'image',
    dtype: 'fp16',
    sizeMB: 44,
    detects: 'Whole-image AI generation',
    published: '97.0% balanced accuracy on the WildRF test set, reported by its author. In a small check for this project, it caught 43 of 54 images labelled AI-generated on Wikimedia Commons and flagged none of 34 camera photos.',
    weakness: 'Not built to find small local edits in a genuine photo.',
    plain: { file: 'model.onnx', short: 440, crop: 384, mean: [0.485, 0.456, 0.406], std: [0.229, 0.224, 0.225] },
  },
  {
    key: 'face-deepfake-v2',
    name: 'Deep-Fake-Detector v2',
    repo: 'onnx-community/Deep-Fake-Detector-v2-Model-ONNX',
    revision: '4ea3d66dfb1bedca29727c6a0c6fa061d5f3f9c9',
    license: 'Apache-2.0',
    kind: 'face',
    dtype: 'q4',
    sizeMB: 57,
    detects: 'Synthetic or swapped faces',
    published: '92.1% accuracy on 56,001 images, reported by its author.',
    weakness: 'Trained on one dataset. Its own card warns that it may not carry over to others.',
    fakeLabel: /fake/i,
  },
  {
    key: 'voice-guard-tiny',
    name: 'Voice Deepfake Guard Tiny',
    repo: 'Tamarillo/voice-deepfake-guard-tiny-en',
    revision: 'a93d93c25ac3f96e57fafc45895dc03a9ca11b6b',
    license: 'Apache-2.0',
    kind: 'voice',
    dtype: 'fp16',
    sizeMB: 47,
    detects: 'Synthetic English speech',
    published: '16.7% average equal error rate across five public test sets, reported by its author. In a small check for this project, it caught two older synthesizers, wrongly flagged none of 10 real speakers, and missed every ElevenLabs v3 and Kokoro sample.',
    weakness: 'English only. It misses current voice generators, so a low score means nothing.',
    fakeLabel: /fake/i,
    lowIsMeaningless: 'this detector misses current voice generators, so a low score is not evidence that a voice is real',
  },
];

export const modelsFor = (kind: MediaKind): ModelSpec[] =>
  MODELS.filter((m) => (kind === 'image' ? m.kind !== 'voice' : kind === 'audio' ? m.kind === 'voice' : m.kind !== 'face'));

export const modelByKey = (key: string) => MODELS.find((m) => m.key === key)!;

export function resultFor(spec: ModelSpec, r: Pick<ModelResult, 'status' | 'detail' | 'score' | 'ms'>): ModelResult {
  const reduced = spec.lowIsMeaningless ? { weight: 'high-only' as const, caveat: spec.lowIsMeaningless } : {};
  return {
    ...reduced, key: spec.key, name: spec.name, repo: spec.repo, version: `${spec.revision.slice(0, 12)} (${spec.dtype})`, license: spec.license, detects: spec.detects, ...r };
}

export type ModelInput = { type: 'image'; data: Uint8ClampedArray; width: number; height: number } | { type: 'audio'; data: Float32Array };
export type Progress = (p: { model: string; loaded: number; total: number }) => void;

type Pending = { resolve: (v: number[]) => void; reject: (e: Error) => void; progress?: Progress; timer: number };
let worker: Worker | null = null;
let seq = 0;
const pending = new Map<number, Pending>();
const TIMEOUT = 240_000;

function getWorker() {
  if (worker) return worker;
  worker = new Worker(new URL('./model.worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }) => {
    const p = pending.get(data.id);
    if (!p) return;
    clearTimeout(p.timer);
    if (data.type === 'progress') {
      p.progress?.(data.progress);
      p.timer = window.setTimeout(() => fail(data.id, 'The model stopped responding'), TIMEOUT);
      return;
    }
    pending.delete(data.id);
    if (data.type === 'done') p.resolve(data.scores);
    else p.reject(new Error(data.message));
  };
  worker.onerror = (e) => {
    for (const id of [...pending.keys()]) fail(id, e.message || 'The model worker crashed');
  };
  return worker;
}

function fail(id: number, message: string) {
  const p = pending.get(id);
  if (!p) return;
  clearTimeout(p.timer);
  pending.delete(id);
  p.reject(new Error(message));
  worker?.terminate();
  worker = null;
}

/** Run a detector on one or more inputs. Returns the model's own synthetic probability for each. */
export function runModel(spec: ModelSpec, inputs: ModelInput[], progress?: Progress): Promise<number[]> {
  return new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject, progress, timer: window.setTimeout(() => fail(id, 'The model did not load in time'), TIMEOUT) });
    const { fakeLabel, ...rest } = spec;
    getWorker().postMessage({ id, spec: { ...rest, fakeLabel: fakeLabel?.source }, inputs });
  });
}

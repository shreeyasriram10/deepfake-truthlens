import type { MediaKind, ModelResult } from './types';

export interface ModelSpec {
  key: string;
  name: string;
  repo: string;
  revision: string;
  license: string;
  kind: 'image' | 'face' | 'voice';
  dtype: 'q8' | 'q4' | 'fp32';
  sizeMB: number;
  detects: string;
  published: string;
  weakness: string;
  /** 'sigmoid': one output, high means synthetic. 'softmax': use the class whose name matches fakeLabel. */
  output: 'sigmoid' | 'softmax';
  fakeLabel?: RegExp;
  /** Resize the short side, then crop the centre, instead of trusting the published processor config. */
  prepare?: { short: number; crop: number };
}

export const MODELS: ModelSpec[] = [
  {
    key: 'community-forensics',
    name: 'Community Forensics ViT-S',
    repo: 'onnx-community/CommunityForensics-DeepfakeDet-ViT-ONNX',
    revision: 'main',
    license: 'MIT',
    kind: 'image',
    dtype: 'q8',
    sizeMB: 37,
    detects: 'Whole-image AI generation',
    published: '97.2% accuracy, 2.1% false positives. The model card marks these figures as unverified.',
    weakness: 'Not built to find small local edits in a genuine photo.',
    output: 'sigmoid',
    // The published config resizes to 440 but leaves out the 384 crop that the network needs.
    prepare: { short: 440, crop: 384 },
  },
  {
    key: 'face-deepfake-v2',
    name: 'Deep-Fake-Detector v2',
    repo: 'onnx-community/Deep-Fake-Detector-v2-Model-ONNX',
    revision: 'main',
    license: 'Apache-2.0',
    kind: 'face',
    dtype: 'q4',
    sizeMB: 57,
    detects: 'Synthetic or swapped faces',
    published: '92.1% accuracy on 56,001 images, reported by its author.',
    weakness: 'Trained on one dataset. Its own card warns that it may not carry over to others.',
    output: 'softmax',
    fakeLabel: /fake/i,
  },
  {
    key: 'voice-guard-tiny',
    name: 'Voice Deepfake Guard Tiny',
    repo: 'Tamarillo/voice-deepfake-guard-tiny-en',
    revision: 'main',
    license: 'Apache-2.0',
    kind: 'voice',
    dtype: 'q8',
    sizeMB: 51,
    detects: 'Synthetic English speech',
    published: '16.7% average equal error rate across five public test sets, reported by its author.',
    weakness: 'English only. Misses many commercial voice generators at the default threshold.',
    output: 'softmax',
    fakeLabel: /fake/i,
  },
];

export const modelsFor = (kind: MediaKind): ModelSpec[] =>
  MODELS.filter((m) => (kind === 'image' ? m.kind !== 'voice' : kind === 'audio' ? m.kind === 'voice' : m.kind !== 'face'));

export const modelByKey = (key: string) => MODELS.find((m) => m.key === key)!;

export function resultFor(spec: ModelSpec, r: Pick<ModelResult, 'status' | 'detail' | 'score' | 'ms'>): ModelResult {
  return { key: spec.key, name: spec.name, repo: spec.repo, version: `${spec.revision} (${spec.dtype})`, license: spec.license, detects: spec.detects, ...r };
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

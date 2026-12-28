import { fft } from './fft';
import { ramp } from './image';
import type { AudioSegment, Measurement } from './types';

export interface Pcm {
  samples: Float32Array;
  rate: number;
  duration: number;
  channels: number;
}

export async function decodeAudio(blob: Blob): Promise<Pcm> {
  const ctx = new OfflineAudioContext(1, 1, 44100);
  const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
  const samples = new Float32Array(buf.length);
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const ch = buf.getChannelData(c);
    for (let i = 0; i < ch.length; i++) samples[i] += ch[i] / buf.numberOfChannels;
  }
  return { samples, rate: buf.sampleRate, duration: buf.duration, channels: buf.numberOfChannels };
}

export function peaks(s: Float32Array, n = 400): number[] {
  const step = Math.max(1, Math.floor(s.length / n));
  return Array.from({ length: Math.min(n, s.length) }, (_, i) => {
    let m = 0;
    for (let j = i * step; j < Math.min(s.length, (i + 1) * step); j++) m = Math.max(m, Math.abs(s[j]));
    return +m.toFixed(4);
  });
}

const N = 1024;
const hann = Float32Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1)));

export function frameMagnitude(s: Float32Array, at: number): Float32Array {
  const re = new Float32Array(N);
  const im = new Float32Array(N);
  for (let i = 0; i < N; i++) re[i] = (s[at + i] ?? 0) * hann[i];
  fft(re, im);
  const out = new Float32Array(N / 2);
  for (let i = 0; i < N / 2; i++) out[i] = Math.hypot(re[i], im[i]);
  return out;
}

export function spectralStats(mag: Float32Array, rate: number) {
  let sum = 0;
  let weighted = 0;
  let logSum = 0;
  for (let i = 1; i < mag.length; i++) {
    const p = mag[i] * mag[i] + 1e-12;
    sum += p;
    weighted += p * i;
    logSum += Math.log(p);
  }
  let acc = 0;
  let roll = mag.length - 1;
  for (let i = 1; i < mag.length; i++) {
    acc += mag[i] * mag[i];
    if (acc >= sum * 0.99) {
      roll = i;
      break;
    }
  }
  const hz = rate / N;
  return { centroid: (weighted / sum) * hz, rolloff: roll * hz, flatness: Math.exp(logSum / (mag.length - 1)) / (sum / (mag.length - 1)) };
}

/** Robust z-scores using the median absolute deviation, so one odd segment cannot hide itself. */
export function robustZ(v: number[]): number[] {
  const med = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] ?? 0;
  const m = med(v);
  const mad = med(v.map((x) => Math.abs(x - m))) * 1.4826;
  // With a near-zero spread every tiny wobble would look extreme, so keep a floor of 5% of the median.
  const scale = Math.max(mad, Math.abs(m) * 0.05, 1e-9);
  return v.map((x) => (x - m) / scale);
}

export function segmentAudio(p: Pcm): AudioSegment[] {
  const len = Math.max(1, Math.min(4, p.duration / 12));
  const count = Math.max(1, Math.min(60, Math.round(p.duration / len)));
  const size = Math.floor(p.samples.length / count);
  const segs: AudioSegment[] = [];
  for (let k = 0; k < count; k++) {
    const from = k * size;
    let e = 0;
    for (let i = from; i < from + size; i++) e += p.samples[i] ** 2;
    const avg = new Float32Array(N / 2);
    const frames = Math.max(1, Math.min(24, Math.floor(size / N)));
    for (let f = 0; f < frames; f++) {
      const mag = frameMagnitude(p.samples, from + Math.floor((f * Math.max(0, size - N)) / frames));
      for (let i = 0; i < avg.length; i++) avg[i] += mag[i] / frames;
    }
    segs.push({ start: from / p.rate, end: (from + size) / p.rate, rms: Math.sqrt(e / size), ...spectralStats(avg, p.rate) });
  }
  const loud = segs.filter((s) => s.rms > 0.005);
  if (loud.length >= 5) {
    const zr = robustZ(loud.map((s) => s.rolloff));
    const zf = robustZ(loud.map((s) => Math.log(s.flatness + 1e-9)));
    loud.forEach((s, i) => {
      if (Math.abs(zr[i]) > 5) s.outlier = `Bandwidth ${zr[i] > 0 ? 'above' : 'below'} the rest of the recording`;
      else if (Math.abs(zf[i]) > 5) s.outlier = 'Noise character differs from the rest of the recording';
    });
  }
  return segs;
}

export function spectrogram(p: Pcm, width = 900, height = 256): string {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(width, height);
  for (let x = 0; x < width; x++) {
    const mag = frameMagnitude(p.samples, Math.floor((x / width) * Math.max(0, p.samples.length - N)));
    for (let y = 0; y < height; y++) {
      const db = 20 * Math.log10(mag[Math.floor(((height - 1 - y) / height) * mag.length)] + 1e-6);
      const [r, g, b] = ramp((db + 60) / 95);
      const i = (y * width + x) * 4;
      img.data[i] = r;
      img.data[i + 1] = g;
      img.data[i + 2] = b;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL('image/jpeg', 0.85);
}

export function audioMeasurements(p: Pcm, segs: AudioSegment[]): Measurement[] {
  let zeros = 0;
  let clipped = 0;
  for (const v of p.samples) {
    if (v === 0) zeros++;
    if (Math.abs(v) >= 0.999) clipped++;
  }
  const pct = (n: number) => `${((n / p.samples.length) * 100).toFixed(2)}%`;
  const loud = segs.filter((s) => s.rms > 0.005);
  const roll = loud.length ? loud.reduce((a, s) => a + s.rolloff, 0) / loud.length : 0;
  return [
    { key: 'rolloff', label: 'Average bandwidth', value: loud.length ? `${(roll / 1000).toFixed(1)} kHz` : 'n/a', explanation: 'The frequency below which 99% of the sound energy sits. Phone calls and many voice generators cut off early.' },
    { key: 'zeros', label: 'Digital silence', value: pct(zeros), explanation: 'Samples that are exactly zero. Real rooms are never perfectly silent, but noise gates and codecs also produce this.' },
    { key: 'clip', label: 'Clipped samples', value: pct(clipped), explanation: 'Samples at the maximum level, which shows overloaded recording or heavy processing.' },
    { key: 'audio-outliers', label: 'Segments that stand out', value: `${segs.filter((s) => s.outlier).length} of ${segs.length}`, explanation: 'Segments whose bandwidth or noise differs sharply from the rest. Splices do this, and so do music and scene changes.' },
  ];
}

/** Up to n four-second windows at 16 kHz, taken from the loudest parts, which is where speech is likely. */
export async function voiceWindows(p: Pcm, n = 4): Promise<{ start: number; data: Float32Array }[]> {
  const RATE = 16000;
  const ctx = new OfflineAudioContext(1, Math.max(1, Math.ceil(p.duration * RATE)), RATE);
  const src = ctx.createBufferSource();
  const buf = ctx.createBuffer(1, p.samples.length, p.rate);
  buf.copyToChannel(p.samples as Float32Array<ArrayBuffer>, 0);
  src.buffer = buf;
  src.connect(ctx.destination);
  src.start();
  const s = (await ctx.startRendering()).getChannelData(0);
  const win = 4 * RATE;
  const out: { start: number; data: Float32Array; e: number }[] = [];
  for (let at = 0; at < s.length; at += win) {
    const data = s.slice(at, at + win);
    const e = Math.sqrt(data.reduce((a, b) => a + b * b, 0) / data.length);
    if (data.length >= RATE && e > 0.005) out.push({ start: at / RATE, data, e });
  }
  return out
    .sort((a, b) => b.e - a.e)
    .slice(0, n)
    .sort((a, b) => a.start - b.start)
    .map(({ start, data }) => ({ start, data }));
}

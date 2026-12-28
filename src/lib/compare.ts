import { audioMeasurements, decodeAudio, peaks, segmentAudio, spectrogram } from './forensics/audio';
import { UploadError, validateUpload } from './forensics/filetype';
import { hammingHex, sha256Hex } from './forensics/hash';
import { blockMeans, dhashOf, makeCanvas, mapToCanvas, outlierRegions, ssim, toLuma } from './forensics/image';
import { imageMetadata } from './forensics/metadata';
import type { Region } from './forensics/types';
import { openVideo, seek } from './forensics/video';

export interface Side {
  name: string;
  size: number;
  type: string;
  sha256: string;
  dims?: string;
  url: string;
}
export interface Comparison {
  kind: 'image' | 'video' | 'audio';
  identical: boolean;
  a: Side;
  b: Side;
  facts: { label: string; value: string; note?: string }[];
  diffUrl?: string;
  regions: Region[];
  metadata: { key: string; a: string; b: string }[];
  frames: { t: number; a: string; b: string; distance: number }[];
  spectra?: { a: string; b: string; wa: number[]; wb: number[] };
  notes: string[];
}

const side = async (f: File, type: string): Promise<Side> => ({ name: f.name, size: f.size, type, sha256: await sha256Hex(f), url: URL.createObjectURL(f) });

function luma(src: CanvasImageSource, w: number, h: number) {
  const { ctx } = makeCanvas(w, h);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, 0, 0, w, h);
  return toLuma(ctx.getImageData(0, 0, w, h));
}

export function diffStats(a: Float32Array, b: Float32Array, w: number, h: number) {
  const map = new Float32Array(a.length);
  let changed = 0;
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    map[i] = Math.abs(a[i] - b[i]);
    sum += map[i];
    // Recompression alone moves pixels by a few levels, so only count clear changes.
    if (map[i] > 16) changed++;
  }
  return { map, changed: changed / a.length, mean: sum / a.length, ssim: ssim(a, b, w, h) };
}

export async function compareFiles(fa: File, fb: File): Promise<Comparison> {
  const [va, vb] = [await validateUpload(fa), await validateUpload(fb)];
  if (va.kind !== vb.kind) throw new UploadError(`Choose two files of the same kind. The first is ${va.kind} and the second is ${vb.kind}.`);
  const [a, b] = [await side(fa, va.type), await side(fb, vb.type)];
  const out: Comparison = { kind: va.kind, identical: a.sha256 === b.sha256, a, b, facts: [], regions: [], metadata: [], frames: [], notes: [] };
  try {
    if (va.kind === 'image') await images(out, fa, fb, va.type, vb.type);
    else if (va.kind === 'video') await videos(out, fa, fb);
    else await sounds(out, fa, fb);
  } catch (e) {
    URL.revokeObjectURL(a.url);
    URL.revokeObjectURL(b.url);
    throw e;
  }
  return out;
}

async function images(out: Comparison, fa: File, fb: File, ta: string, tb: string) {
  const [ba, bb] = await Promise.all([createImageBitmap(fa), createImageBitmap(fb)]).catch(() => {
    throw new UploadError('One of these images could not be decoded.');
  });
  out.a.dims = `${ba.width} × ${ba.height}`;
  out.b.dims = `${bb.width} × ${bb.height}`;
  const s = Math.min(1, 1024 / Math.max(ba.width, ba.height));
  const w = Math.max(8, Math.round(ba.width * s));
  const h = Math.max(8, Math.round(ba.height * s));
  const d = diffStats(luma(ba, w, h), luma(bb, w, h), w, h);
  const ratio = Math.abs(ba.width / ba.height - bb.width / bb.height) / (ba.width / ba.height);
  if (ratio > 0.02) out.notes.push('The two images have different shapes, so the second was stretched to fit. One is probably cropped, and the pixel comparison is not reliable.');
  const ham = hammingHex(dhashOf(ba), dhashOf(bb));
  out.facts.push(
    { label: 'Structural similarity', value: `${(d.ssim * 100).toFixed(1)}%`, note: '100% means the same structure everywhere.' },
    { label: 'Clearly changed pixels', value: `${(d.changed * 100).toFixed(2)}%`, note: 'Pixels that differ by more than 16 of 255 brightness levels.' },
    { label: 'Visual hash distance', value: `${ham} of 64`, note: ham <= 10 ? 'Probably the same picture.' : 'Probably different pictures.' },
  );
  out.diffUrl = mapToCanvas(d.map, w, h, 64).toDataURL('image/png');
  out.regions = d.changed > 0.0005 && ratio <= 0.02 ? outlierRegions(blockMeans(d.map, w, h), 2, 2) : [];
  const [ma, mb] = [await imageMetadata(fa, ta), await imageMetadata(fb, tb)];
  const toMap = (m: typeof ma) => new Map(m.entries.map((e) => [`${e.group}: ${e.key}`, e.value]));
  const [xa, xb] = [toMap(ma), toMap(mb)];
  out.metadata = [...new Set([...xa.keys(), ...xb.keys()])].filter((k) => xa.get(k) !== xb.get(k)).map((k) => ({ key: k, a: xa.get(k) ?? 'Not present', b: xb.get(k) ?? 'Not present' }));
  ba.close();
  bb.close();
}

async function videos(out: Comparison, fa: File, fb: File) {
  const A = await openVideo(fa);
  try {
    const B = await openVideo(fb);
    try {
      out.a.dims = `${A.v.videoWidth} × ${A.v.videoHeight}, ${A.v.duration.toFixed(2)} s`;
      out.b.dims = `${B.v.videoWidth} × ${B.v.videoHeight}, ${B.v.duration.toFixed(2)} s`;
      const dur = Math.min(A.v.duration, B.v.duration);
      if (Math.abs(A.v.duration - B.v.duration) > 0.2) out.notes.push(`The videos differ in length by ${Math.abs(A.v.duration - B.v.duration).toFixed(1)} s. Frames are matched by time, so a cut shifts everything after it.`);
      const n = 12;
      const shot = (v: HTMLVideoElement) => {
        const { canvas, ctx } = makeCanvas(240, Math.max(8, Math.round((240 * v.videoHeight) / v.videoWidth)));
        ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
        return { url: canvas.toDataURL('image/jpeg', 0.75), hash: dhashOf(canvas), px: luma(canvas, 64, 64) };
      };
      for (let i = 0; i < n; i++) {
        const t = ((i + 0.5) / n) * dur;
        await Promise.all([seek(A.v, t), seek(B.v, t)]);
        const [p, q] = [shot(A.v), shot(B.v)];
        // A visual hash alone misses brightness changes on flat frames, so use whichever measure is larger.
        const px = p.px.reduce((s, v, k) => s + Math.abs(v - q.px[k]), 0) / p.px.length;
        out.frames.push({ t, a: p.url, b: q.url, distance: Math.max(hammingHex(p.hash, q.hash), Math.round(px)) });
      }
      const diff = out.frames.filter((f) => f.distance > 10).length;
      out.facts.push({ label: 'Frames that differ', value: `${diff} of ${n}`, note: 'Compared at the same time in both videos.' });
    } finally {
      B.close();
    }
  } finally {
    A.close();
  }
}

async function sounds(out: Comparison, fa: File, fb: File) {
  const [pa, pb] = await Promise.all([decodeAudio(fa), decodeAudio(fb)]).catch(() => {
    throw new UploadError('One of these recordings could not be decoded.');
  });
  out.a.dims = `${pa.duration.toFixed(2)} s`;
  out.b.dims = `${pb.duration.toFixed(2)} s`;
  const [wa, wb] = [peaks(pa.samples), peaks(pb.samples)];
  const n = Math.min(wa.length, wb.length);
  const mean = (x: number[]) => x.slice(0, n).reduce((s, v) => s + v, 0) / n;
  const [ma, mb] = [mean(wa), mean(wb)];
  let num = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < n; i++) {
    num += (wa[i] - ma) * (wb[i] - mb);
    da += (wa[i] - ma) ** 2;
    db += (wb[i] - mb) ** 2;
  }
  out.facts.push({ label: 'Loudness shape match', value: da && db ? `${((num / Math.sqrt(da * db)) * 100).toFixed(1)}%` : 'n/a', note: 'Correlation of the two waveforms’ outlines. A shifted copy scores low.' });
  const [xa, xb] = [audioMeasurements(pa, segmentAudio(pa)), audioMeasurements(pb, segmentAudio(pb))];
  xa.forEach((m, i) => out.facts.push({ label: m.label, value: `${m.value} and ${xb[i].value}`, note: 'First file, then second.' }));
  out.spectra = { a: spectrogram(pa, 700, 180), b: spectrogram(pb, 700, 180), wa, wb };
}

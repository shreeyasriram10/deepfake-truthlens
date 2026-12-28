import { LIMITS, UploadError } from './filetype';
import { robustZ } from './audio';
import { drawScaled, laplacianSharpness, noiseResidual, toLuma } from './image';
import type { Measurement, TimelinePoint } from './types';

function once(v: HTMLVideoElement, ev: string, ms: number) {
  return new Promise<void>((res, rej) => {
    const t = setTimeout(() => done(new Error(`Timed out waiting for the video (${ev})`)), ms);
    const ok = () => done();
    const bad = () => done(new UploadError('This browser cannot decode the video. Try an H.264 MP4 or a WebM file.'));
    function done(e?: Error) {
      clearTimeout(t);
      v.removeEventListener(ev, ok);
      v.removeEventListener('error', bad);
      if (e) rej(e);
      else res();
    }
    v.addEventListener(ev, ok);
    v.addEventListener('error', bad);
  });
}

export async function openVideo(file: Blob) {
  const v = document.createElement('video');
  v.muted = true;
  v.playsInline = true;
  v.preload = 'auto';
  const url = URL.createObjectURL(file);
  const close = () => {
    v.removeAttribute('src');
    v.load();
    URL.revokeObjectURL(url);
  };
  try {
    v.src = url;
    await once(v, 'loadeddata', 30_000);
    if (!Number.isFinite(v.duration)) {
      // Recorded WebM files often carry no duration until the player is pushed past the end.
      v.currentTime = 1e7;
      await once(v, 'seeked', 15_000);
    }
    if (!v.videoWidth) throw new UploadError('This file has no video track.');
    if (v.duration > LIMITS.video.seconds!) throw new UploadError(`This video is ${Math.round(v.duration / 60)} minutes long. The limit is ${LIMITS.video.seconds! / 60} minutes.`);
  } catch (e) {
    close();
    throw e;
  }
  return { v, close };
}

export async function seek(v: HTMLVideoElement, t: number) {
  const target = Math.min(t, Math.max(0, v.duration - 0.05));
  if (Math.abs(v.currentTime - target) < 0.001) return;
  const p = once(v, 'seeked', 15_000);
  v.currentTime = target;
  await p;
}

export async function sampleFrames(v: HTMLVideoElement, count: number, onFrame: (i: number, n: number) => void) {
  const points: TimelinePoint[] = [];
  const frames: ImageData[] = [];
  let prev: Float32Array | null = null;
  for (let i = 0; i < count; i++) {
    const t = ((i + 0.5) / count) * v.duration;
    await seek(v, t);
    const { canvas, ctx } = drawScaled(v, v.videoWidth, v.videoHeight, 640);
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const luma = toLuma(img);
    let diff: number | undefined;
    if (prev) {
      let s = 0;
      for (let k = 0; k < luma.length; k++) s += Math.abs(luma[k] - prev[k]);
      diff = s / luma.length;
    }
    const res = noiseResidual(luma, canvas.width, canvas.height);
    points.push({ t, thumb: drawScaled(canvas, canvas.width, canvas.height, 200).canvas.toDataURL('image/jpeg', 0.7), diff, sharpness: laplacianSharpness(luma, canvas.width, canvas.height), noise: res.reduce((a, b) => a + b, 0) / res.length });
    frames.push(img);
    prev = luma;
    onFrame(i + 1, count);
  }
  return { points: flagFrames(points), frames };
}

export function flagFrames(points: TimelinePoint[]): TimelinePoint[] {
  if (points.length < 5) return points;
  const zs = robustZ(points.map((p) => Math.log((p.sharpness ?? 0) + 1)));
  const zn = robustZ(points.map((p) => p.noise ?? 0));
  return points.map((p, i) => ({ ...p, outlier: Math.abs(zs[i]) > 5 ? 'Sharpness differs sharply from other frames' : Math.abs(zn[i]) > 5 ? 'Noise level differs sharply from other frames' : undefined }));
}

export function videoMeasurements(points: TimelinePoint[], audio: boolean | null): Measurement[] {
  const d = points.map((p) => p.diff).filter((x): x is number => x !== undefined);
  return [
    { key: 'frames', label: 'Frames sampled', value: `${points.length}`, explanation: 'Evenly spaced across the video. Frames in between were not looked at.' },
    { key: 'change', label: 'Average change between samples', value: d.length ? `${(d.reduce((a, b) => a + b, 0) / d.length).toFixed(1)} / 255` : 'n/a', explanation: 'Mean brightness change from one sampled frame to the next. Cuts and motion raise it.' },
    { key: 'outliers', label: 'Frames that stand out', value: `${points.filter((p) => p.outlier).length} of ${points.length}`, explanation: 'Frames whose sharpness or noise differs strongly from the rest. Cuts, focus changes and titles do this too.' },
    { key: 'audio', label: 'Audio track', value: audio === null ? 'Could not be read' : audio ? 'Present' : 'Silent', explanation: 'When there is a readable audio track, it is analysed separately below.' },
  ];
}

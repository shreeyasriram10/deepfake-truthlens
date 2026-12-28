import type { FaceLandmarker } from '@mediapipe/tasks-vision';
import { makeCanvas } from './image';

const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
let landmarker: Promise<FaceLandmarker> | null = null;

async function load() {
  if (!document.createElement('canvas').getContext('webgl2')) throw new Error('this browser has no WebGL, which the face finder needs');
  const [{ FaceLandmarker }, loader, binary] = await Promise.all([
    import('@mediapipe/tasks-vision'),
    import('@mediapipe/tasks-vision/vision_wasm_internal.js?url'),
    import('@mediapipe/tasks-vision/vision_wasm_internal.wasm?url'),
  ]);
  return FaceLandmarker.createFromOptions(
    { wasmLoaderPath: loader.default, wasmBinaryPath: binary.default },
    { baseOptions: { modelAssetPath: MODEL_URL, delegate: 'CPU' }, runningMode: 'IMAGE', numFaces: 5 },
  );
}

export interface FaceFind {
  crops: ImageData[];
  overlay: string | null;
}

/** Locate faces, return a padded square crop of each one and a drawing of the landmarks. */
export async function findFaces(preview: HTMLCanvasElement): Promise<FaceFind> {
  landmarker ??= load();
  let fl: FaceLandmarker;
  try {
    fl = await landmarker;
  } catch (e) {
    landmarker = null;
    throw e;
  }
  const { faceLandmarks } = fl.detect(preview);
  if (!faceLandmarks.length) return { crops: [], overlay: null };
  const { width: w, height: h } = preview;
  const o = makeCanvas(w, h);
  o.ctx.drawImage(preview, 0, 0);
  o.ctx.fillStyle = 'rgba(5,8,22,.35)';
  o.ctx.fillRect(0, 0, w, h);
  o.ctx.fillStyle = '#00E5FF';
  o.ctx.strokeStyle = '#00E5FF';
  const dot = Math.max(1, w / 700);
  const crops = faceLandmarks.map((pts) => {
    const xs = pts.map((p) => p.x * w);
    const ys = pts.map((p) => p.y * h);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    pts.forEach((p) => o.ctx.fillRect(p.x * w - dot / 2, p.y * h - dot / 2, dot, dot));
    o.ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
    const side = Math.max(x1 - x0, y1 - y0) * 1.5;
    const c = makeCanvas(224, 224);
    c.ctx.drawImage(preview, (x0 + x1) / 2 - side / 2, (y0 + y1) / 2 - side / 2, side, side, 0, 0, 224, 224);
    return c.ctx.getImageData(0, 0, 224, 224);
  });
  return { crops, overlay: o.canvas.toDataURL('image/jpeg', 0.85) };
}

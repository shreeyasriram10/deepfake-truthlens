import { spectrum2d, periodicPeak } from './fft';
import { dhashFromLuma } from './hash';
import type { Artifact, Measurement, Region } from './types';

export interface Pixels {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

const WORK = 1024;

export function makeCanvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { canvas: c, ctx: c.getContext('2d', { willReadFrequently: true })! };
}

export function drawScaled(src: CanvasImageSource, sw: number, sh: number, max: number) {
  const s = Math.min(1, max / Math.max(sw, sh));
  const { canvas, ctx } = makeCanvas(Math.max(1, Math.round(sw * s)), Math.max(1, Math.round(sh * s)));
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
  return { canvas, ctx };
}

export function toLuma(p: Pixels): Float32Array {
  const out = new Float32Array(p.width * p.height);
  for (let i = 0, j = 0; i < out.length; i++, j += 4) out[i] = 0.299 * p.data[j] + 0.587 * p.data[j + 1] + 0.114 * p.data[j + 2];
  return out;
}

export function dhashOf(src: CanvasImageSource): string {
  const { ctx } = makeCanvas(9, 8);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, 0, 0, 9, 8);
  return dhashFromLuma(toLuma(ctx.getImageData(0, 0, 9, 8)));
}

/** Residual left after subtracting a 3x3 mean, which keeps mostly sensor noise and fine edges. */
export function noiseResidual(luma: Float32Array, w: number, h: number): Float32Array {
  const out = new Float32Array(luma.length);
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const m =
        (luma[i - w - 1] + luma[i - w] + luma[i - w + 1] + luma[i - 1] + luma[i] + luma[i + 1] + luma[i + w - 1] + luma[i + w] + luma[i + w + 1]) / 9;
      out[i] = Math.abs(luma[i] - m);
    }
  return out;
}

export interface BlockMap {
  cols: number;
  rows: number;
  size: number;
  values: Float32Array;
  mean: number;
  sd: number;
}

export function blockMeans(map: Float32Array, w: number, h: number, size = 16): BlockMap {
  const cols = Math.max(1, Math.floor(w / size));
  const rows = Math.max(1, Math.floor(h / size));
  const values = new Float32Array(cols * rows);
  for (let by = 0; by < rows; by++)
    for (let bx = 0; bx < cols; bx++) {
      let s = 0;
      let n = 0;
      for (let y = by * size; y < Math.min(h, by * size + size); y++)
        for (let x = bx * size; x < Math.min(w, bx * size + size); x++) {
          s += map[y * w + x];
          n++;
        }
      values[by * cols + bx] = s / n;
    }
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const sd = Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length);
  return { cols, rows, size, values, mean, sd };
}

/** Group outlier blocks (above mean + k standard deviations) into boxes, as fractions of the picture. */
export function outlierRegions(m: BlockMap, k = 3, minBlocks = 3): Region[] {
  if (m.sd < 0.05) return [];
  const hot = Array.from(m.values, (v) => v > m.mean + k * m.sd);
  const seen = new Set<number>();
  const out: (Region & { n: number })[] = [];
  for (let i = 0; i < hot.length; i++) {
    if (!hot[i] || seen.has(i)) continue;
    const stack = [i];
    seen.add(i);
    let x0 = m.cols;
    let y0 = m.rows;
    let x1 = 0;
    let y1 = 0;
    let n = 0;
    while (stack.length) {
      const c = stack.pop()!;
      const x = c % m.cols;
      const y = Math.floor(c / m.cols);
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
      n++;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          const q = ny * m.cols + nx;
          if (nx >= 0 && ny >= 0 && nx < m.cols && ny < m.rows && hot[q] && !seen.has(q)) {
            seen.add(q);
            stack.push(q);
          }
        }
    }
    if (n >= minBlocks) out.push({ x: x0 / m.cols, y: y0 / m.rows, w: (x1 - x0 + 1) / m.cols, h: (y1 - y0 + 1) / m.rows, n });
  }
  return out
    .sort((a, b) => b.n - a.n)
    .slice(0, 6)
    .map(({ x, y, w, h }) => ({ x, y, w, h }));
}

/** Dark blue to cyan to amber to white. */
export function ramp(t: number): [number, number, number] {
  const stops = [
    [5, 8, 22],
    [24, 72, 150],
    [0, 200, 225],
    [255, 190, 60],
    [255, 250, 235],
  ];
  const p = Math.min(0.9999, Math.max(0, t)) * (stops.length - 1);
  const i = Math.floor(p);
  const f = p - i;
  return [0, 1, 2].map((c) => stops[i][c] + (stops[i + 1][c] - stops[i][c]) * f) as [number, number, number];
}

export function mapToCanvas(map: Float32Array, w: number, h: number, hi: number, lo = 0) {
  const { canvas, ctx } = makeCanvas(w, h);
  const img = ctx.createImageData(w, h);
  for (let i = 0; i < map.length; i++) {
    const [r, g, b] = ramp((map[i] - lo) / (hi - lo || 1));
    img.data[i * 4] = r;
    img.data[i * 4 + 1] = g;
    img.data[i * 4 + 2] = b;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

export function percentile(a: Float32Array, p: number): number {
  const step = Math.max(1, Math.floor(a.length / 20000));
  const s: number[] = [];
  for (let i = 0; i < a.length; i += step) s.push(a[i]);
  s.sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.floor(s.length * p))];
}

async function reencode(canvas: HTMLCanvasElement, quality: number): Promise<ImageData> {
  const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('JPEG encoding failed'))), 'image/jpeg', quality));
  const bmp = await createImageBitmap(blob);
  const { ctx } = makeCanvas(canvas.width, canvas.height);
  ctx.drawImage(bmp, 0, 0);
  bmp.close();
  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}

/** Error level analysis: re-save at a known JPEG quality and measure how much each pixel moves. */
export async function errorLevel(canvas: HTMLCanvasElement, quality = 0.9): Promise<Float32Array> {
  const a = canvas.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, canvas.width, canvas.height).data;
  const b = (await reencode(canvas, quality)).data;
  const out = new Float32Array(canvas.width * canvas.height);
  for (let i = 0, j = 0; i < out.length; i++, j += 4)
    out[i] = (Math.abs(a[j] - b[j]) + Math.abs(a[j + 1] - b[j + 1]) + Math.abs(a[j + 2] - b[j + 2])) / 3;
  return out;
}

const STD_LUMA_SUM = 3688;

/** Estimate the JPEG quality last used, from the luminance quantisation table in the file. */
export function jpegQuality(b: Uint8Array): number | null {
  let i = 2;
  while (i + 4 < b.length && b[i] === 0xff) {
    const marker = b[i + 1];
    if (marker === 0xda) break;
    const len = (b[i + 2] << 8) | b[i + 3];
    if (marker === 0xdb) {
      let p = i + 4;
      while (p < i + 2 + len) {
        const wide = b[p] >> 4;
        const id = b[p] & 15;
        p++;
        let sum = 0;
        for (let k = 0; k < 64; k++) {
          sum += wide ? (b[p] << 8) | b[p + 1] : b[p];
          p += wide ? 2 : 1;
        }
        if (id === 0) {
          const scale = (sum / STD_LUMA_SUM) * 100;
          return Math.max(1, Math.min(100, Math.round(scale <= 100 ? (200 - scale) / 2 : 5000 / scale)));
        }
      }
    }
    i += 2 + len;
  }
  return null;
}

export function variance(a: Float32Array): number {
  let m = 0;
  for (const v of a) m += v;
  m /= a.length;
  let s = 0;
  for (const v of a) s += (v - m) ** 2;
  return s / a.length;
}

export function laplacianSharpness(luma: Float32Array, w: number, h: number): number {
  const out = new Float32Array(luma.length);
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      out[i] = 4 * luma[i] - luma[i - 1] - luma[i + 1] - luma[i - w] - luma[i + w];
    }
  return variance(out);
}

/** Structural similarity over 8x8 windows. 1 means identical. */
export function ssim(a: Float32Array, b: Float32Array, w: number, h: number): number {
  const C1 = 6.5025;
  const C2 = 58.5225;
  let total = 0;
  let n = 0;
  for (let y = 0; y + 8 <= h; y += 8)
    for (let x = 0; x + 8 <= w; x += 8) {
      let ma = 0;
      let mb = 0;
      let aa = 0;
      let bb = 0;
      let ab = 0;
      for (let j = 0; j < 8; j++)
        for (let i = 0; i < 8; i++) {
          const p = a[(y + j) * w + x + i];
          const q = b[(y + j) * w + x + i];
          ma += p;
          mb += q;
          aa += p * p;
          bb += q * q;
          ab += p * q;
        }
      ma /= 64;
      mb /= 64;
      const va = aa / 64 - ma * ma;
      const vb = bb / 64 - mb * mb;
      const cov = ab / 64 - ma * mb;
      total += ((2 * ma * mb + C1) * (2 * cov + C2)) / ((ma * ma + mb * mb + C1) * (va + vb + C2));
      n++;
    }
  return n ? total / n : 1;
}

export async function imageForensics(bmp: ImageBitmap, file: File, type: string) {
  const { canvas, ctx } = drawScaled(bmp, bmp.width, bmp.height, WORK);
  const { width: w, height: h } = canvas;
  const luma = toLuma(ctx.getImageData(0, 0, w, h));

  const ela = await errorLevel(canvas);
  const elaBlocks = blockMeans(ela, w, h);
  const noise = noiseResidual(luma, w, h);
  const noiseBlocks = blockMeans(noise, w, h);
  const regions = outlierRegions(elaBlocks);

  // Take the spectrum at full resolution, because resizing would hide the pattern being looked for.
  let n = 256;
  while (n * 2 <= Math.min(bmp.width, bmp.height, 512)) n *= 2;
  let peak: number | null = null;
  let specUrl: string | null = null;
  if (Math.min(bmp.width, bmp.height) >= 256) {
    const t = makeCanvas(n, n);
    t.ctx.drawImage(bmp, (bmp.width - n) >> 1, (bmp.height - n) >> 1, n, n, 0, 0, n, n);
    const spec = spectrum2d(toLuma(t.ctx.getImageData(0, 0, n, n)), n);
    peak = periodicPeak(spec, n);
    specUrl = mapToCanvas(spec, n, n, percentile(spec, 0.999), percentile(spec, 0.02)).toDataURL('image/jpeg', 0.85);
  }

  const artifacts: Artifact[] = [
    { key: 'ela', label: 'Compression error map', caption: 'Each pixel shows how much it changed when the picture was saved again as a 90% JPEG. Edges and texture are naturally brighter.', dataUrl: mapToCanvas(ela, w, h, Math.max(4, percentile(ela, 0.995))).toDataURL('image/jpeg', 0.82) },
    { key: 'noise', label: 'Noise residual', caption: 'Fine detail left after smoothing. A pasted or generated area can carry different noise from its surroundings, but so can sky, blur and text.', dataUrl: mapToCanvas(noise, w, h, Math.max(4, percentile(noise, 0.995))).toDataURL('image/jpeg', 0.82) },
  ];
  if (specUrl) artifacts.push({ key: 'spectrum', label: 'Frequency spectrum', caption: `Fourier transform of the central ${n} × ${n} pixels. Isolated bright dots away from the axes point to a repeating pixel pattern.`, dataUrl: specUrl });

  const measurements: Measurement[] = [
    { key: 'ela', label: 'Average compression error', value: `${elaBlocks.mean.toFixed(2)} / 255`, explanation: `Varies by ${elaBlocks.sd.toFixed(2)} between 16-pixel blocks. ${regions.length ? `${regions.length} area${regions.length > 1 ? 's stand' : ' stands'} out by more than three standard deviations.` : 'No area stands out by more than three standard deviations.'}` },
    { key: 'noise', label: 'Noise unevenness', value: noiseBlocks.mean > 0.01 ? (noiseBlocks.sd / noiseBlocks.mean).toFixed(2) : 'n/a', explanation: 'How much fine noise varies across the picture, relative to its average. Busy scenes score high for ordinary reasons.' },
  ];
  if (peak !== null) measurements.push({ key: 'peak', label: 'Strongest repeating pattern', value: `${peak.toFixed(1)} σ`, explanation: 'How far the strongest isolated frequency stands above its neighbours. Fabric, screens and halftone printing also raise it.' });
  if (type === 'image/jpeg') {
    const q = jpegQuality(new Uint8Array(await file.slice(0, 256 * 1024).arrayBuffer()));
    if (q !== null) measurements.push({ key: 'jpegq', label: 'Estimated JPEG quality', value: `${q}`, explanation: q < 75 ? 'Heavily compressed. Messaging apps and social networks do this, and it hides forensic traces.' : 'Estimated from the quantisation table stored in the file.' });
  }
  return { artifacts, measurements, regions, dhash: dhashOf(bmp), thumb: drawScaled(bmp, bmp.width, bmp.height, 480).canvas.toDataURL('image/jpeg', 0.8), preview: canvas };
}

/** In-place radix-2 FFT. Length must be a power of two. */
export function fft(re: Float32Array, im: Float32Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const half = len >> 1;
    for (let k = 0; k < half; k++) {
      const wr = Math.cos(ang * k);
      const wi = Math.sin(ang * k);
      for (let i = k; i < n; i += len) {
        const j = i + half;
        const xr = re[j] * wr - im[j] * wi;
        const xi = re[j] * wi + im[j] * wr;
        re[j] = re[i] - xr;
        im[j] = im[i] - xi;
        re[i] += xr;
        im[i] += xi;
      }
    }
  }
}

/** Centred log-magnitude spectrum of an n-by-n luma tile, Hann windowed. */
export function spectrum2d(tile: Float32Array, n: number): Float32Array {
  const re = new Float32Array(n * n);
  const im = new Float32Array(n * n);
  const win = Float32Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1)));
  let mean = 0;
  for (const v of tile) mean += v;
  mean /= tile.length;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) re[y * n + x] = (tile[y * n + x] - mean) * win[x] * win[y];
  for (let y = 0; y < n; y++) fft(re.subarray(y * n, y * n + n), im.subarray(y * n, y * n + n));
  const cr = new Float32Array(n);
  const ci = new Float32Array(n);
  const out = new Float32Array(n * n);
  const h = n / 2;
  for (let x = 0; x < n; x++) {
    for (let y = 0; y < n; y++) {
      cr[y] = re[y * n + x];
      ci[y] = im[y * n + x];
    }
    fft(cr, ci);
    for (let y = 0; y < n; y++) out[((y + h) % n) * n + ((x + h) % n)] = Math.log1p(Math.hypot(cr[y], ci[y]));
  }
  return out;
}

/**
 * How far the strongest isolated peak stands above its own frequency ring, in standard deviations.
 * Regular upsampling grids give sharp isolated peaks; most photographs do not.
 */
export function periodicPeak(spec: Float32Array, n: number): number {
  const h = n / 2;
  const sum = new Float64Array(h);
  const sq = new Float64Array(h);
  const cnt = new Float64Array(h);
  const ring = (x: number, y: number) => Math.round(Math.hypot(x - h, y - h));
  // The axes carry strong energy in any framed picture, so they are left out.
  const usable = (x: number, y: number) => Math.abs(x - h) > 3 && Math.abs(y - h) > 3;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const r = ring(x, y);
      if (r >= h || !usable(x, y)) continue;
      const v = spec[y * n + x];
      sum[r] += v;
      sq[r] += v * v;
      cnt[r]++;
    }
  let max = 0;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const r = ring(x, y);
      if (r >= h || r < n / 8 || !usable(x, y) || cnt[r] < 16) continue;
      const m = sum[r] / cnt[r];
      const sd = Math.sqrt(Math.max(sq[r] / cnt[r] - m * m, 1e-6));
      max = Math.max(max, (spec[y * n + x] - m) / sd);
    }
  return max;
}

export async function sha256Hex(data: Blob | string): Promise<string> {
  const buf = typeof data === 'string' ? new TextEncoder().encode(data) : await data.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** 64-bit difference hash from a 9x8 luma grid. Similar pictures get similar hashes. */
export function dhashFromLuma(luma: ArrayLike<number>): string {
  let out = '';
  let nibble = 0;
  let n = 0;
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++) {
      nibble = (nibble << 1) | (luma[y * 9 + x] < luma[y * 9 + x + 1] ? 1 : 0);
      if (++n % 4 === 0) {
        out += nibble.toString(16);
        nibble = 0;
      }
    }
  return out;
}

export function hammingHex(a: string, b: string): number {
  let d = 0;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    let v = parseInt(a[i] ?? '0', 16) ^ parseInt(b[i] ?? '0', 16);
    while (v) {
      d += v & 1;
      v >>= 1;
    }
  }
  return d;
}

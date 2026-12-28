import type { MediaKind } from './types';

const MB = 1024 * 1024;
export const LIMITS: Record<MediaKind, { bytes: number; seconds?: number }> = {
  image: { bytes: 30 * MB },
  video: { bytes: 200 * MB, seconds: 600 },
  audio: { bytes: 60 * MB, seconds: 1200 },
};
/** Decoding a decompression bomb would take the tab down, so cap pixels as well as bytes. */
export const MAX_PIXELS = 80_000_000;

const ascii = (b: Uint8Array, at: number, n: number) => String.fromCharCode(...b.subarray(at, at + n));

/** Identify a file from its leading bytes. The name and browser-declared type are never trusted. */
export function sniffType(b: Uint8Array): string | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b[0] === 0x89 && ascii(b, 1, 3) === 'PNG') return 'image/png';
  if (ascii(b, 0, 4) === 'GIF8') return 'image/gif';
  if (ascii(b, 0, 4) === 'RIFF') {
    const sub = ascii(b, 8, 4);
    if (sub === 'WEBP') return 'image/webp';
    if (sub === 'WAVE') return 'audio/wav';
    if (sub === 'AVI ') return 'video/x-msvideo';
  }
  if (ascii(b, 4, 4) === 'ftyp') {
    const brand = ascii(b, 8, 4);
    if (brand.startsWith('avif') || brand === 'avis') return 'image/avif';
    if (['heic', 'heix', 'hevc', 'mif1', 'msf1'].includes(brand)) return 'image/heic';
    if (brand.startsWith('M4A') || brand.startsWith('M4B')) return 'audio/mp4';
    if (brand === 'qt  ') return 'video/quicktime';
    return 'video/mp4';
  }
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return 'video/webm';
  if (ascii(b, 0, 4) === 'OggS') return 'audio/ogg';
  if (ascii(b, 0, 4) === 'fLaC') return 'audio/flac';
  if (ascii(b, 0, 3) === 'ID3') return 'audio/mpeg';
  if (b[0] === 0xff && (b[1] & 0xf6) === 0xf0) return 'audio/aac';
  if (b[0] === 0xff && (b[1] & 0xe0) === 0xe0 && (b[1] & 0x06) !== 0) return 'audio/mpeg';
  return null;
}

export class UploadError extends Error {}

export async function validateUpload(file: File): Promise<{ kind: MediaKind; type: string; mismatch: boolean }> {
  if (file.size === 0) throw new UploadError('This file is empty.');
  const head = new Uint8Array(await file.slice(0, 32).arrayBuffer());
  let type = sniffType(head);
  if (!type) throw new UploadError('This is not a supported image, video or audio file. Its contents do not match any format TruthLens can read.');
  if (type === 'image/heic') throw new UploadError('HEIC photos cannot be decoded in the browser. Export the photo as JPEG and try again. Exporting may remove metadata.');
  // WebM and Ogg containers can hold either audio or video; the declared type settles which.
  if (type === 'video/webm' && file.type.startsWith('audio/')) type = 'audio/webm';
  if (type === 'audio/ogg' && file.type.startsWith('video/')) type = 'video/ogg';
  const kind = type.split('/')[0] as MediaKind;
  const limit = LIMITS[kind].bytes;
  if (file.size > limit) throw new UploadError(`This ${kind} is ${(file.size / MB).toFixed(0)} MB. The limit is ${limit / MB} MB.`);
  const declaredKind = file.type.split('/')[0];
  const jpg = (t: string) => t.replace('image/jpg', 'image/jpeg');
  const mismatch = !!file.type && (declaredKind !== kind || (kind === 'image' && jpg(file.type) !== type));
  return { kind, type, mismatch };
}

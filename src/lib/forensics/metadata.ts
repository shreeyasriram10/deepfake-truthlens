import type { MetadataResult } from './types';

const EDITORS = /photoshop|lightroom|gimp|affinity|snapseed|facetune|picsart|canva|pixelmator|premiere|after effects|davinci|capcut|faceapp/i;
const GENERATORS: [RegExp, string][] = [
  [/stable diffusion|sd-metadata|automatic1111|"?sampler"?\s*:|\bsteps: \d+.*\bsampler:/is, 'Stable Diffusion'],
  [/comfyui|"class_type"/i, 'ComfyUI'],
  [/midjourney/i, 'Midjourney'],
  [/dall[·-]?e/i, 'DALL·E'],
  [/adobe firefly/i, 'Adobe Firefly'],
  [/\bflux(\.1|-dev|-schnell|\.2)/i, 'FLUX'],
  [/invokeai/i, 'InvokeAI'],
  [/novelai/i, 'NovelAI'],
  [/made with google ai|imagen|gemini/i, 'Google AI'],
];
const AI_SOURCE = /trainedAlgorithmicMedia/i;

/** Read tEXt, iTXt and zTXt keywords from a PNG. Image generators often store their prompt here. */
export function pngText(b: Uint8Array): { key: string; value: string }[] {
  const out: { key: string; value: string }[] = [];
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let p = 8;
  while (p + 12 <= b.length) {
    const len = dv.getUint32(p);
    const type = String.fromCharCode(b[p + 4], b[p + 5], b[p + 6], b[p + 7]);
    if (p + 12 + len > b.length || type === 'IEND') break;
    const body = b.subarray(p + 8, p + 8 + len);
    const z = body.indexOf(0);
    if (z > 0) {
      const key = new TextDecoder('latin1').decode(body.subarray(0, z));
      if (type === 'tEXt') out.push({ key, value: new TextDecoder('latin1').decode(body.subarray(z + 1)) });
      if (type === 'zTXt') out.push({ key, value: '(compressed text)' });
      if (type === 'iTXt') {
        const compressed = body[z + 1] === 1;
        let q = body.indexOf(0, z + 3);
        q = q < 0 ? q : body.indexOf(0, q + 1);
        out.push({ key, value: compressed || q < 0 ? '(compressed text)' : new TextDecoder().decode(body.subarray(q + 1)) });
      }
    }
    p += 12 + len;
  }
  return out;
}

export function namedGenerator(text: string): string | undefined {
  if (AI_SOURCE.test(text)) return 'an AI generator (IPTC digital source type)';
  return GENERATORS.find(([re]) => re.test(text))?.[1];
}

const show = (v: unknown): string => {
  if (v instanceof Date) return Number.isNaN(+v) ? 'Invalid date' : v.toISOString().replace('T', ' ').replace('.000Z', ' UTC');
  if (v instanceof Uint8Array || ArrayBuffer.isView(v)) return `${(v as Uint8Array).byteLength} bytes`;
  if (Array.isArray(v)) return v.map(show).join(', ');
  if (v && typeof v === 'object') return JSON.stringify(v);
  return String(v);
};

export async function imageMetadata(file: File, type: string): Promise<MetadataResult> {
  const res: MetadataResult = { entries: [], flags: [] };
  let raw: Record<string, Record<string, unknown>> | undefined;
  try {
    const exifr = (await import('exifr')).default;
    raw = await exifr.parse(file, { mergeOutput: false, tiff: true, exif: true, gps: true, xmp: true, iptc: true, icc: false, jfif: true, ihdr: true } as never);
  } catch {
    res.flags.push({ level: 'info', text: 'The metadata block could not be parsed.' });
  }
  for (const [group, vals] of Object.entries(raw ?? {})) {
    if (!vals || typeof vals !== 'object') continue;
    for (const [key, v] of Object.entries(vals)) {
      if (v === undefined || res.entries.length >= 200) continue;
      res.entries.push({ group: group === 'ifd0' ? 'camera' : group, key, value: show(v).slice(0, 600) });
    }
  }
  if (type === 'image/png') {
    const bytes = new Uint8Array(await file.slice(0, 8 * 1024 * 1024).arrayBuffer());
    for (const t of pngText(bytes)) res.entries.push({ group: 'png text', key: t.key, value: t.value.slice(0, 2000) });
  }
  return addFlags(res, raw);
}

export function addFlags(res: MetadataResult, raw?: Record<string, Record<string, unknown>>): MetadataResult {
  const pick = (k: string) => res.entries.find((e) => e.key === k)?.value;
  // Only fields that name the producing software count. A caption that mentions Midjourney proves nothing.
  const producer = res.entries
    .filter((e) => /software|creatortool|parameters|workflow|^prompt$|digitalsourcetype|sd-metadata|invokeai|^credit$|^make$|^source$/i.test(e.key))
    .map((e) => (e.key === 'parameters' ? `stable diffusion ${e.value}` : `${e.key}: ${e.value}`))
    .join('\n');
  const gen = namedGenerator(producer);
  if (gen) {
    res.aiGeneratorNamed = gen;
    res.flags.push({ level: 'strong', text: `The file’s own metadata names ${gen}. Metadata can be edited, but this is a direct statement in the file.` });
  }
  const software = [pick('Software'), pick('CreatorTool')].filter(Boolean).join(', ');
  if (EDITORS.test(software)) res.flags.push({ level: 'notice', text: `Saved with editing software (${software}). Cropping or colour correction leaves the same mark as heavier edits.` });
  const taken = raw?.exif?.DateTimeOriginal;
  const saved = raw?.ifd0?.ModifyDate;
  if (taken instanceof Date && saved instanceof Date && +saved - +taken > 60_000)
    res.flags.push({ level: 'notice', text: `Saved again after capture: taken ${show(taken)}, last modified ${show(saved)}.` });
  if (raw?.gps && Object.keys(raw.gps).length) res.flags.push({ level: 'notice', text: 'Contains GPS coordinates. Remove them before sharing this file if the location is private.' });
  if (!pick('Make') && !pick('Model') && !gen) res.flags.push({ level: 'info', text: 'No camera details. Most social networks and messaging apps strip them, so this says little by itself.' });
  return res;
}

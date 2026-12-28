import { describe, expect, it } from 'vitest';
import { robustZ, segmentAudio, spectralStats, frameMagnitude } from '@/lib/forensics/audio';
import { fft, periodicPeak, spectrum2d } from '@/lib/forensics/fft';
import { sniffType, validateUpload } from '@/lib/forensics/filetype';
import { dhashFromLuma, hammingHex, sha256Hex } from '@/lib/forensics/hash';
import { blockMeans, jpegQuality, outlierRegions, ssim } from '@/lib/forensics/image';
import { addFlags, namedGenerator, pngText } from '@/lib/forensics/metadata';
import { interpretStore } from '@/lib/forensics/provenance';
import type { ModelResult, ProvenanceResult } from '@/lib/forensics/types';
import { classify, trustScore } from '@/lib/forensics/verdict';
import { metrics } from '@/lib/benchmark';
import { canonical, pdfSafe, toCsv } from '@/lib/report';
import { LESSONS } from '@/lib/lessons';
import { readFileSync } from 'node:fs';

const bytes = (...b: (number | string)[]) => Uint8Array.from(b.flatMap((x) => (typeof x === 'string' ? [...x].map((c) => c.charCodeAt(0)) : [x])));

describe('file checks', () => {
  it('identifies formats from bytes', () => {
    expect(sniffType(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe('image/jpeg');
    expect(sniffType(bytes(0x89, 'PNG', 13, 10))).toBe('image/png');
    expect(sniffType(bytes('RIFF', 0, 0, 0, 0, 'WAVE'))).toBe('audio/wav');
    expect(sniffType(bytes('RIFF', 0, 0, 0, 0, 'WEBP'))).toBe('image/webp');
    expect(sniffType(bytes(0, 0, 0, 24, 'ftypisom'))).toBe('video/mp4');
    expect(sniffType(bytes(0, 0, 0, 24, 'ftypM4A '))).toBe('audio/mp4');
    expect(sniffType(bytes('ID3', 4))).toBe('audio/mpeg');
    expect(sniffType(bytes('<svg xmlns'))).toBeNull();
    expect(sniffType(bytes('MZ', 0x90, 0))).toBeNull();
  });
  it('rejects a program renamed to .jpg, empty files and HTML', async () => {
    await expect(validateUpload(new File([bytes('MZ', 0x90, 0)], 'a.jpg', { type: 'image/jpeg' }))).rejects.toThrow(/not a supported/);
    await expect(validateUpload(new File([], 'a.jpg'))).rejects.toThrow(/empty/);
    await expect(validateUpload(new File(['<html>'], 'a.png', { type: 'image/png' }))).rejects.toThrow(/not a supported/);
  });
  it('notices when the declared type is wrong', async () => {
    const r = await validateUpload(new File([bytes(0x89, 'PNG', 13, 10)], 'a.jpg', { type: 'image/jpeg' }));
    expect(r).toEqual({ kind: 'image', type: 'image/png', mismatch: true });
  });
});

describe('signal maths', () => {
  it('SHA-256 matches a published vector', async () => {
    expect(await sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });
  it('FFT finds a pure tone in the right bin', () => {
    const re = Float32Array.from({ length: 64 }, (_, i) => Math.cos((2 * Math.PI * 5 * i) / 64));
    const im = new Float32Array(64);
    fft(re, im);
    const mag = Array.from(re, (r, i) => Math.hypot(r, im[i]));
    expect(mag.indexOf(Math.max(...mag))).toBe(5);
    expect(mag[5]).toBeCloseTo(32, 3);
  });
  it('a repeating pattern gives a much stronger spectral peak than noise', () => {
    let s = 7;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const n = 256;
    const noise = Float32Array.from({ length: n * n }, () => rnd() * 255);
    const grid = noise.map((v, i) => v * 0.3 + 60 * Math.cos((2 * Math.PI * 60 * (i % n)) / n) * Math.cos((2 * Math.PI * 60 * Math.floor(i / n)) / n));
    expect(periodicPeak(spectrum2d(grid, n), n)).toBeGreaterThan(periodicPeak(spectrum2d(noise, n), n) * 1.5);
  });
  it('SSIM is 1 for identical input and lower after a change', () => {
    const a = Float32Array.from({ length: 1024 }, (_, i) => (i * 37) % 255);
    expect(ssim(a, a, 32, 32)).toBeCloseTo(1, 5);
    expect(ssim(a, a.map((v, i) => (i % 3 ? v : 0)), 32, 32)).toBeLessThan(0.9);
  });
  it('outlier regions find a planted patch and ignore a flat map', () => {
    const w = 320;
    const m = new Float32Array(w * w).fill(1);
    for (let y = 160; y < 208; y++) for (let x = 64; x < 112; x++) m[y * w + x] = 40;
    const [r] = outlierRegions(blockMeans(m, w, w));
    expect(r).toEqual({ x: 0.2, y: 0.5, w: 0.15, h: 0.15 });
    expect(outlierRegions(blockMeans(new Float32Array(w * w).fill(1), w, w))).toEqual([]);
  });
  it('visual hashes', () => {
    const l = Array.from({ length: 72 }, (_, i) => i % 9);
    expect(dhashFromLuma(l)).toBe('ffffffffffffffff');
    expect(hammingHex('ff', '0f')).toBe(4);
  });
  it('estimates JPEG quality from a real file', () => {
    const q = jpegQuality(readFileSync('public/samples/earth-apollo17.jpg'));
    expect(q).toBeGreaterThan(20);
    expect(q).toBeLessThanOrEqual(100);
  });
  it('flags a spliced low-bandwidth audio segment and nothing in steady noise', () => {
    let s = 3;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647 - 0.5;
    const rate = 16000;
    const x = Float32Array.from({ length: rate * 24 }, () => rnd() * 0.4);
    expect(segmentAudio({ samples: x, rate, duration: 24, channels: 1 }).filter((g) => g.outlier)).toHaveLength(0);
    for (let i = rate * 10; i < rate * 12; i++) x[i] = 0.2 * Math.sin((2 * Math.PI * 300 * i) / rate);
    const odd = segmentAudio({ samples: x, rate, duration: 24, channels: 1 }).filter((g) => g.outlier);
    expect(odd).toHaveLength(1);
    expect(odd[0].start).toBeCloseTo(10, 1);
  });
  it('spectral centroid tracks pitch', () => {
    const tone = (hz: number) => spectralStats(frameMagnitude(Float32Array.from({ length: 1024 }, (_, i) => Math.sin((2 * Math.PI * hz * i) / 16000)), 0), 16000).centroid;
    expect(tone(1000)).toBeGreaterThan(900);
    expect(tone(1000)).toBeLessThan(1100);
    expect(robustZ([1, 1, 1, 1, 9])[4]).toBeGreaterThan(5);
  });
});

describe('metadata', () => {
  const chunk = (type: string, body: Uint8Array) => {
    const b = new Uint8Array(12 + body.length);
    new DataView(b.buffer).setUint32(0, body.length);
    b.set(bytes(type), 4);
    b.set(body, 8);
    return b;
  };
  it('reads PNG text chunks and stops safely on truncated ones', () => {
    const png = Uint8Array.from([...bytes(0x89, 'PNG', 13, 10, 26, 10), ...chunk('tEXt', bytes('parameters', 0, 'a cat, Steps: 20, Sampler: Euler')), ...chunk('IEND', new Uint8Array())]);
    expect(pngText(png)).toEqual([{ key: 'parameters', value: 'a cat, Steps: 20, Sampler: Euler' }]);
    expect(pngText(png.subarray(0, 30))).toEqual([]);
  });
  it('names a generator only when a producer field says so', () => {
    const run = (key: string, value: string) => addFlags({ entries: [{ group: 'x', key, value }], flags: [] }).aiGeneratorNamed;
    expect(run('parameters', 'cat, Steps: 20')).toBe('Stable Diffusion');
    expect(run('Software', 'Midjourney 7')).toBe('Midjourney');
    expect(run('ImageDescription', 'My review of Midjourney')).toBeUndefined();
    expect(run('Software', 'Adobe Photoshop 26')).toBeUndefined();
    expect(namedGenerator('digitalsourcetype: trainedAlgorithmicMedia')).toMatch(/AI generator/);
  });
});

const prov = (p: Partial<ProvenanceResult> = {}): ProvenanceResult => ({ status: 'missing', summary: '', aiDeclared: false, chain: [], issues: [], ...p });
const model = (score?: number, status: ModelResult['status'] = 'completed'): ModelResult => ({ key: `m${score}`, name: `Model ${score}`, repo: '', version: '', license: '', detects: '', status, score, detail: '' });
const base = { provenance: prov(), metadata: { entries: [], flags: [] } };

describe('results', () => {
  it('never claims a result without a detector', () => {
    expect(classify({ ...base, models: [] }).classification).toBe('inconclusive');
    expect(classify({ ...base, models: [model(undefined, 'failed')] }).classification).toBe('inconclusive');
    expect(trustScore({ ...base, models: [model(undefined, 'failed')] })).toBeNull();
  });
  it.each([
    [[0.95], 'potentially_manipulated'],
    [[0.85], 'potentially_manipulated'],
    [[0.05], 'no_manipulation_detected'],
    [[0.6], 'inconclusive'],
    [[0.95, 0.05], 'inconclusive'],
    [[0.95, 0.5], 'potentially_manipulated'],
    [[0.05, 0.5], 'inconclusive'],
  ])('scores %j give %s', (s, want) => expect(classify({ ...base, models: s.map((x) => model(x)) }).classification).toBe(want));
  it('a low voice score never clears a recording, but a high one still counts', () => {
    const voice = (s: number) => ({ ...model(s), weight: 'high-only' as const, caveat: 'it misses new voices' });
    const low = classify({ ...base, models: [voice(0.06)] });
    expect(low.classification).toBe('inconclusive');
    expect(low.reasons[0]).toContain('it misses new voices');
    expect(trustScore({ ...base, models: [voice(0.06)] })).toBeNull();
    expect(classify({ ...base, models: [voice(0.97)] }).classification).toBe('potentially_manipulated');
    expect(classify({ ...base, models: [model(0.1), voice(0.06)] }).classification).toBe('no_manipulation_detected');
  });
  it('scores from tiny pictures never decide a result', () => {
    const tiny = (s: number) => ({ ...model(s), weight: 'none' as const, caveat: 'it is tiny' });
    expect(classify({ ...base, models: [tiny(0.99)] }).classification).toBe('inconclusive');
    expect(classify({ ...base, models: [tiny(0.01)] }).classification).toBe('inconclusive');
  });
  it('evidence in the file outranks a low score', () => {
    expect(classify({ ...base, models: [model(0.02)], provenance: prov({ status: 'invalid' }) }).classification).toBe('potentially_manipulated');
    expect(classify({ ...base, models: [], metadata: { entries: [], flags: [], aiGeneratorNamed: 'Midjourney' } }).classification).toBe('potentially_manipulated');
  });
  it('an untrusted signer alone is not suspicious', () => {
    expect(classify({ ...base, models: [model(0.1)], provenance: prov({ status: 'valid_untrusted' }) }).classification).toBe('no_manipulation_detected');
  });
  it('trust score stays within 0 to 100 and adds up', () => {
    const t = trustScore({ ...base, models: [model(1), model(1)], provenance: prov({ status: 'invalid', aiDeclared: true }) })!;
    expect(t.score).toBe(0);
    const u = trustScore({ ...base, models: [model(0.2)] })!;
    expect(u.score).toBe(50 + u.factors[0].points);
  });
});

describe('Content Credentials', () => {
  const m = { active_manifest: 'a', manifests: { a: { title: 'x', signature_info: { issuer: 'Test' }, assertions: [] } } };
  it('separates untrusted signers from tampering', () => {
    expect(interpretStore({ ...m, validation_state: 'Valid', validation_status: [{ code: 'signingCredential.untrusted' }] }).status).toBe('valid_untrusted');
    expect(interpretStore({ ...m, validation_state: 'Trusted' }).status).toBe('valid');
    expect(interpretStore({ ...m, validation_state: 'Invalid', validation_status: [{ code: 'assertion.dataHash.mismatch' }] }).status).toBe('invalid');
  });
});

describe('reports and benchmark', () => {
  it('canonical JSON ignores key order and survives a round trip', () => {
    const v = { b: [1, { d: undefined, c: 'é' }], a: null };
    expect(canonical(v)).toBe('{"a":null,"b":[1,{"c":"é"}]}');
    expect(canonical(JSON.parse(JSON.stringify(v)))).toBe(canonical(v));
  });
  it('CSV cells cannot run as formulas', () => {
    expect(toCsv([['=HYPERLINK("x")', -5, 'a"b']])).toBe(`"'=HYPERLINK(""x"")","-5","a""b"`);
  });
  it('PDF text keeps Latin-1 and replaces the rest visibly', () => {
    expect(pdfSafe('naïve “x” – தமிழ்')).toMatch(/^naïve "x" - \?+$/);
  });
  it('computes metrics', () => {
    const r = metrics([{ score: 0.9, fake: true }, { score: 0.2, fake: true }, { score: 0.9, fake: false }, { score: 0.1, fake: false }], 0.5);
    expect(r).toMatchObject({ tp: 1, fn: 1, fp: 1, tn: 1, precision: 0.5, recall: 0.5, f1: 0.5, falsePositiveRate: 0.5 });
    expect(metrics([{ score: 0.1, fake: false }], 0.5).precision).toBeNull();
  });
  it('every quiz answer exists', () => {
    for (const l of LESSONS) for (const q of l.quiz) expect(q.options[q.correct]).toBeTruthy();
  });
});

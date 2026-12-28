import type { Analysis, ModelResult, Region, TimelinePoint } from './types';
import { audioMeasurements, decodeAudio, peaks, segmentAudio, spectrogram, voiceWindows, type Pcm } from './audio';
import { LIMITS, MAX_PIXELS, UploadError, validateUpload } from './filetype';
import { sha256Hex } from './hash';
import { drawScaled, imageForensics } from './image';
import { imageMetadata } from './metadata';
import { modelByKey, modelsFor, resultFor, runModel, type ModelInput, type ModelSpec } from './models';
import { checkProvenance } from './provenance';
import { openVideo, sampleFrames, videoMeasurements } from './video';
import { classify, limitationsFor, nextStepsFor } from './verdict';

export const ENGINE = 'truthlens-engine 2.0.0';

/** The image detector works at 440 pixels. Smaller pictures must be enlarged, which has produced false alarms. */
export const MIN_SIDE = 440;

export interface Stage {
  label: string;
  /** 0 to 1 when the stage can be measured. Never estimated. */
  fraction?: number;
}
export interface Options {
  runModels: boolean;
  onStage?: (s: Stage) => void;
}

const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));

function reason(e: unknown) {
  const m = msg(e);
  if (/fetch|network|load failed|connection/i.test(m)) return 'Could not download the model. Check your connection and run the analysis again.';
  return `Did not finish: ${m.length > 160 ? `${m.slice(0, 160)}…` : m}`;
}

async function detect(spec: ModelSpec, inputs: ModelInput[], describe: (scores: number[]) => { score: number; detail: string }, opts: Options): Promise<{ result: ModelResult; scores: number[] | null }> {
  const t0 = performance.now();
  try {
    const scores = await runModel(spec, inputs, (p) =>
      opts.onStage?.(p.total > 1 && p.loaded < p.total ? { label: `Downloading ${p.model} (${Math.round(p.loaded / 1e6)} of ${Math.round(p.total / 1e6)} MB)`, fraction: p.loaded / p.total } : { label: `Running ${p.model}` }),
    );
    return { result: resultFor(spec, { status: 'completed', ...describe(scores), ms: Math.round(performance.now() - t0) }), scores };
  } catch (e) {
    return { result: resultFor(spec, { status: 'failed', detail: reason(e) }), scores: null };
  }
}

const skipped = (specs: ModelSpec[], detail: string) => specs.map((s) => resultFor(s, { status: 'skipped', detail }));
const pct = (n: number) => `${(n * 100).toFixed(1)}%`;
const asInput = (d: ImageData): ModelInput => ({ type: 'image', data: d.data, width: d.width, height: d.height });

export async function analyzeFile(file: File, opts: Options): Promise<Analysis> {
  const t0 = performance.now();
  const stage = (label: string, fraction?: number) => opts.onStage?.({ label, fraction });

  stage('Checking the file');
  const { kind, type, mismatch } = await validateUpload(file);
  const warnings: string[] = [];
  if (mismatch) warnings.push(`The file says it is ${file.type}, but its contents are ${type}.`);

  stage('Computing SHA-256');
  const sha256 = await sha256Hex(file);
  stage('Checking Content Credentials');
  const provenance = await checkProvenance(file, type);

  const a: Analysis = {
    id: crypto.randomUUID(),
    kind,
    createdAt: new Date().toISOString(),
    durationMs: 0,
    engine: ENGINE,
    file: { name: file.name.slice(0, 255), size: file.size, declaredType: file.type || 'not given', detectedType: type, sha256 },
    classification: 'inconclusive',
    reasons: [],
    models: [],
    provenance,
    metadata: { entries: [], flags: [] },
    measurements: [],
    artifacts: [],
    regions: [] as Region[],
    faces: null,
    timeline: [] as TimelinePoint[],
    segments: [],
    limitations: [],
    nextSteps: [],
    warnings,
  };

  if (kind === 'image') await analyzeImage(a, file, type, opts, stage);
  else if (kind === 'audio') {
    stage('Decoding audio');
    let pcm: Pcm;
    try {
      pcm = await decodeAudio(file);
    } catch {
      throw new UploadError('This browser cannot decode the audio. Try a WAV or MP3 file.');
    }
    if (pcm.duration > LIMITS.audio.seconds!) throw new UploadError(`This recording is ${Math.round(pcm.duration / 60)} minutes long. The limit is ${LIMITS.audio.seconds! / 60} minutes.`);
    a.file.duration = pcm.duration;
    a.metadata.flags.push({ level: 'info', text: 'Audio tags are not read. Format, duration and channels come from decoding the file.' });
    await analyzeAudio(a, pcm, opts, stage);
  } else await analyzeVideo(a, file, opts, stage);

  Object.assign(a, classify(a));
  a.limitations = limitationsFor(kind, a.models);
  a.nextSteps = nextStepsFor(a);
  a.durationMs = Math.round(performance.now() - t0);
  return a;
}

type SetStage = (label: string, fraction?: number) => void;

async function analyzeImage(a: Analysis, file: File, type: string, opts: Options, stage: SetStage) {
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file);
  } catch {
    throw new UploadError('This image is damaged or uses a format this browser cannot decode.');
  }
  try {
    if (bmp.width * bmp.height > MAX_PIXELS) throw new UploadError('This image has too many pixels to analyse safely in the browser (limit: 80 megapixels).');
    Object.assign(a.file, { width: bmp.width, height: bmp.height });
    stage('Reading metadata');
    a.metadata = await imageMetadata(file, type);
    stage('Measuring compression, noise and frequency');
    const f = await imageForensics(bmp, file, type);
    Object.assign(a, { artifacts: f.artifacts, measurements: f.measurements, regions: f.regions, thumb: f.thumb });
    a.file.dhash = f.dhash;
    if (!opts.runModels) {
      a.models = skipped(modelsFor('image'), 'AI detectors were switched off for this analysis.');
      return;
    }
    const [general, face] = [modelByKey('detectra'), modelByKey('face-deepfake-v2')];
    stage(`Loading ${general.name}`);
    const whole = drawScaled(bmp, bmp.width, bmp.height, 1600);
    const { result } = await detect(general, [asInput(whole.ctx.getImageData(0, 0, whole.canvas.width, whole.canvas.height))], ([s]) => ({ score: s, detail: `Scored the whole image ${pct(s)} synthetic.` }), opts);
    if (Math.min(bmp.width, bmp.height) < MIN_SIDE) Object.assign(result, { weight: 'none', caveat: `the picture is only ${Math.min(bmp.width, bmp.height)} pixels on its short side, and scores below ${MIN_SIDE} pixels are unreliable` });
    a.models.push(result);

    stage('Looking for faces');
    try {
      const { findFaces } = await import('./face');
      const { crops, overlay } = await findFaces(f.preview);
      a.faces = crops.length;
      if (overlay) a.artifacts.push({ key: 'faces', label: 'Face landmarks', caption: `${crops.length} face${crops.length > 1 ? 's' : ''} found. Each one is cropped and scored on its own.`, dataUrl: overlay });
      if (!crops.length) a.models.push(...skipped([face], 'No face was found, and this detector only works on faces.'));
      else {
        const r = await detect(face, crops.map(asInput), (s) => ({ score: Math.max(...s), detail: `Highest score across ${s.length} face${s.length > 1 ? 's' : ''}: ${s.map(pct).join(', ')}.` }), opts);
        a.models.push(r.result);
      }
    } catch (e) {
      a.models.push(resultFor(face, { status: 'failed', detail: `Face detection is unavailable. ${reason(e)}` }));
    }
  } finally {
    bmp.close();
  }
}

async function analyzeAudio(a: Analysis, pcm: Pcm, opts: Options, stage: SetStage) {
  stage('Measuring the spectrum');
  a.waveform = peaks(pcm.samples);
  a.segments = segmentAudio(pcm);
  a.artifacts.push({ key: 'spectrogram', label: 'Spectrogram', caption: `Time runs left to right, frequency bottom to top (0 to ${(pcm.rate / 2000).toFixed(0)} kHz). Hard horizontal edges show a bandwidth limit.`, dataUrl: spectrogram(pcm) });
  a.measurements.push(...audioMeasurements(pcm, a.segments));
  const spec = modelByKey('voice-guard-tiny');
  if (!opts.runModels) {
    a.models.push(...skipped([spec], 'AI detectors were switched off for this analysis.'));
    return;
  }
  const wins = await voiceWindows(pcm);
  if (!wins.length) {
    a.models.push(...skipped([spec], 'No part of the audio was loud and long enough to score. It needs at least one second of speech.'));
    return;
  }
  stage(`Loading ${spec.name}`);
  const { result, scores } = await detect(
    spec,
    wins.map((w) => ({ type: 'audio', data: w.data })),
    (s) => ({ score: s.reduce((x, y) => x + y, 0) / s.length, detail: `Average of ${s.length} window${s.length > 1 ? 's' : ''} of up to 4 seconds: ${s.map(pct).join(', ')}.` }),
    opts,
  );
  a.models.push(result);
  scores?.forEach((s, i) => {
    const mid = wins[i].start + 2;
    const seg = a.segments.find((g) => mid >= g.start && mid < g.end);
    if (seg) seg.modelScore = s;
  });
}

async function analyzeVideo(a: Analysis, file: File, opts: Options, stage: SetStage) {
  stage('Opening the video');
  const { v, close } = await openVideo(file);
  try {
    Object.assign(a.file, { width: v.videoWidth, height: v.videoHeight, duration: v.duration });
    a.metadata.flags.push({ level: 'info', text: 'Video container tags are not read. Dimensions and duration come from decoding the file.' });
    const tiny = Math.min(v.videoWidth, v.videoHeight) < MIN_SIDE;
    const count = Math.max(4, Math.min(24, Math.round(v.duration * 2)));
    const { points, frames } = await sampleFrames(v, count, (i, n) => stage(`Extracting frame ${i} of ${n}`, i / n));
    a.timeline = points;
    a.thumb = points[Math.floor(points.length / 2)].thumb;

    let pcm: Pcm | null = null;
    try {
      stage('Reading the audio track');
      pcm = await decodeAudio(file);
    } catch {
      /* No audio track, or a codec this browser cannot decode. */
    }
    const audible = pcm ? pcm.samples.some((x) => Math.abs(x) > 0.002) : null;
    a.measurements = videoMeasurements(points, audible);

    const spec = modelByKey('detectra');
    if (opts.runModels) {
      const every = Math.ceil(frames.length / 8);
      const idx = frames.map((_, i) => i).filter((i) => i % every === 0);
      stage(`Loading ${spec.name}`);
      const { result, scores } = await detect(
        spec,
        idx.map((i) => asInput(frames[i])),
        (s) => {
          const mid = [...s].sort((x, y) => x - y)[Math.floor(s.length / 2)];
          return { score: mid, detail: `Median across ${s.length} sampled frames. Range ${pct(Math.min(...s))} to ${pct(Math.max(...s))}.` };
        },
        opts,
      );
      if (tiny) Object.assign(result, { weight: 'none', caveat: `the video is only ${Math.min(v.videoWidth, v.videoHeight)} pixels on its short side, and scores below ${MIN_SIDE} pixels are unreliable` });
      a.models.push(result);
      scores?.forEach((s, k) => (a.timeline[idx[k]].modelScore = s));
    } else a.models = skipped([spec], 'AI detectors were switched off for this analysis.');
    if (pcm && audible) await analyzeAudio(a, pcm, opts, stage);
    else a.models.push(...skipped([modelByKey('voice-guard-tiny')], audible === false ? 'The audio track is silent.' : 'There is no audio track this browser can read.'));
  } finally {
    close();
  }
}

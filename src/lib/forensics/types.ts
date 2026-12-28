export type MediaKind = 'image' | 'video' | 'audio';

export type Classification = 'potentially_manipulated' | 'no_manipulation_detected' | 'inconclusive' | 'unavailable';

export interface FileFacts {
  name: string;
  size: number;
  declaredType: string;
  detectedType: string;
  sha256: string;
  dhash?: string;
  width?: number;
  height?: number;
  duration?: number;
}

export type ModelStatus = 'completed' | 'skipped' | 'failed';

export interface ModelResult {
  key: string;
  name: string;
  repo: string;
  version: string;
  license: string;
  detects: string;
  status: ModelStatus;
  /** Probability from 0 to 1 that the input is synthetic, exactly as the model returned it. */
  score?: number;
  detail: string;
  ms?: number;
  /** 'high-only': a low score says nothing. 'none': too unreliable here to affect the result. Default: both ends count. */
  weight?: 'high-only' | 'none';
  /** Why the weight is reduced, in words for the reader. */
  caveat?: string;
}

export type ProvenanceStatus = 'valid' | 'valid_untrusted' | 'invalid' | 'missing' | 'unsupported' | 'error';

export interface ProvenanceNode {
  label: string;
  title: string;
  generator?: string;
  signer?: string;
  signedAt?: string;
  actions: { action: string; when?: string; tool?: string; sourceType?: string }[];
  ingredients: { title: string; relationship?: string }[];
}

export interface ProvenanceResult {
  status: ProvenanceStatus;
  summary: string;
  aiDeclared: boolean;
  chain: ProvenanceNode[];
  issues: { code: string; explanation?: string }[];
}

export interface MetadataResult {
  entries: { group: string; key: string; value: string }[];
  flags: { level: 'info' | 'notice' | 'strong'; text: string }[];
  /** The file itself names an AI generator (for example embedded Stable Diffusion parameters). */
  aiGeneratorNamed?: string;
}

export interface Measurement {
  key: string;
  label: string;
  value: string;
  explanation: string;
}

export interface Artifact {
  key: string;
  label: string;
  caption: string;
  dataUrl: string;
}

export interface TimelinePoint {
  t: number;
  thumb?: string;
  /** Mean absolute luma change from the previous sample, 0 to 255. */
  diff?: number;
  sharpness?: number;
  noise?: number;
  modelScore?: number;
  outlier?: string;
}

export interface AudioSegment {
  start: number;
  end: number;
  rms: number;
  centroid: number;
  rolloff: number;
  flatness: number;
  modelScore?: number;
  outlier?: string;
}

export interface Region {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Analysis {
  id: string;
  kind: MediaKind;
  createdAt: string;
  durationMs: number;
  engine: string;
  file: FileFacts;
  classification: Classification;
  reasons: string[];
  models: ModelResult[];
  provenance: ProvenanceResult;
  metadata: MetadataResult;
  measurements: Measurement[];
  artifacts: Artifact[];
  regions: Region[];
  faces: number | null;
  timeline: TimelinePoint[];
  segments: AudioSegment[];
  waveform?: number[];
  thumb?: string;
  limitations: string[];
  nextSteps: string[];
  warnings: string[];
}

export const CLASSIFICATION_LABEL: Record<Classification, string> = {
  potentially_manipulated: 'Potentially manipulated',
  no_manipulation_detected: 'No manipulation detected by available checks',
  inconclusive: 'Inconclusive',
  unavailable: 'Analysis unavailable or failed',
};

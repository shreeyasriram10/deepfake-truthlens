import type { Analysis, Classification, MediaKind, MetadataResult, ModelResult, ProvenanceResult } from './types';

/** Published so anyone can check how a result was reached. */
export const THRESHOLDS = { high: 0.85, low: 0.3 };

type Input = { models: ModelResult[]; provenance: ProvenanceResult; metadata: MetadataResult };
const note = (m: ModelResult) => `${m.name} scored it ${pct(m.score!)} synthetic, but ${m.caveat}.`;
const pct = (p: number) => `${Math.round(p * 100)}%`;

/** Declared or signed evidence first, then models. Pixel measurements never decide a result. */
export function classify({ models, provenance, metadata }: Input): { classification: Classification; reasons: string[] } {
  const done = models.filter((m) => m.status === 'completed' && m.score !== undefined);
  const high = done.filter((m) => m.score! >= THRESHOLDS.high && m.weight !== 'none');
  const low = done.filter((m) => m.score! <= THRESHOLDS.low && !m.weight);
  const discounted = done.filter((m) => !high.includes(m) && !low.includes(m) && m.caveat);
  const reasons: string[] = [];

  if (provenance.status === 'invalid') reasons.push('Its Content Credentials fail validation, so the file changed after it was signed.');
  if (provenance.aiDeclared && provenance.status !== 'invalid') reasons.push('Its signed Content Credentials declare AI-generated content.');
  if (metadata.aiGeneratorNamed) reasons.push(`Its metadata names ${metadata.aiGeneratorNamed} as the source.`);
  if (reasons.length) {
    high.forEach((m) => reasons.push(`${m.name} also scored it ${pct(m.score!)} synthetic.`));
    low.forEach((m) => reasons.push(`${m.name} scored it only ${pct(m.score!)} synthetic, which does not outweigh the evidence in the file itself.`));
    return { classification: 'potentially_manipulated', reasons };
  }
  if (!done.length) {
    return { classification: 'inconclusive', reasons: ['No AI detector completed, so there is not enough evidence for a result. The file checks below still ran.'] };
  }
  if (high.length && low.length) {
    return { classification: 'inconclusive', reasons: [`The detectors disagree: ${done.map((m) => `${m.name} ${pct(m.score!)}`).join(', ')}. They look for different things, so read each one separately.`] };
  }
  if (high.length) return { classification: 'potentially_manipulated', reasons: high.map((m) => `${m.name} scored it ${pct(m.score!)} synthetic, above the ${pct(THRESHOLDS.high)} threshold.`) };
  if (low.length && low.length + discounted.length === done.length && discounted.every((m) => m.score! <= THRESHOLDS.low)) {
    return { classification: 'no_manipulation_detected', reasons: [...low.map((m) => `${m.name} scored it ${pct(m.score!)} synthetic, below the ${pct(THRESHOLDS.low)} threshold.`), ...discounted.map(note), 'This does not prove the file is authentic.'] };
  }
  return { classification: 'inconclusive', reasons: done.map((m) => discounted.includes(m) ? note(m) : `${m.name} scored it ${pct(m.score!)} synthetic${m.score! > THRESHOLDS.low && m.score! < THRESHOLDS.high ? ', which is between the two thresholds' : ''}.`) };
}

export interface TrustFactor {
  label: string;
  points: number;
}

/** Transparent sum of evidence, starting from 50. Null when there is nothing to base it on. */
export function trustScore(a: Input): { score: number; factors: TrustFactor[] } | null {
  const f: TrustFactor[] = [];
  for (const m of a.models)
    if (m.status === 'completed' && m.score !== undefined && (!m.weight || (m.weight === 'high-only' && m.score >= THRESHOLDS.high))) f.push({ label: `${m.name}: ${pct(m.score)} synthetic`, points: Math.round((0.5 - m.score) * 60) });
  const s = a.provenance.status;
  if (s === 'valid') f.push({ label: 'Valid Content Credentials from a trusted signer', points: 20 });
  if (s === 'valid_untrusted') f.push({ label: 'Content Credentials intact, signer not confirmed', points: 5 });
  if (s === 'invalid') f.push({ label: 'Content Credentials fail validation', points: -35 });
  if (a.provenance.aiDeclared) f.push({ label: 'Credentials declare AI generation', points: -35 });
  if (a.metadata.aiGeneratorNamed) f.push({ label: 'Metadata names an AI generator', points: -35 });
  if (!f.length) return null;
  return { score: Math.max(0, Math.min(100, 50 + f.reduce((t, x) => t + x.points, 0))), factors: f };
}

export function limitationsFor(kind: MediaKind, models: ModelResult[]): string[] {
  const out = ['Detectors make mistakes in both directions. A score is a model’s opinion, not the chance that the file is fake.'];
  if (kind === 'image') out.push('Resizing, screenshots and recompression weaken every check on this page.');
  if (kind === 'image') out.push('Face swaps and small local edits are not specifically detected. The detector looks for whole-image generation.');
  if (kind === 'video') out.push('Only sampled frames were checked, using an image detector that misses AI-generated video. Lip-sync and face-swap tracking across frames are not implemented.');
  if (kind === 'audio') out.push('The voice detector was trained on English speech. Music, noise and other languages give unreliable scores.');
  if (kind !== 'audio') out.push('Compression, noise and frequency maps show where to look. They do not show that something was edited.');
  if (models.some((m) => m.status !== 'completed')) out.push('Some detectors did not run. Their status is listed with the results.');
  return out;
}

export function nextStepsFor(a: Pick<Analysis, 'kind' | 'classification' | 'provenance'>): string[] {
  const out = [a.kind === 'audio' ? 'Contact the speaker through a number or channel you already trust.' : 'Run a reverse image search to find the earliest copy and its context.'];
  out.push('Ask for the original file. Copies from messaging apps lose metadata and detail.');
  if (a.provenance.status === 'missing') out.push('Check whether the publisher offers a version with Content Credentials.');
  if (a.classification !== 'no_manipulation_detected') out.push('Get a second opinion from an independent detector or a forensic specialist before you act on this.');
  out.push('Check what the media claims against independent reporting. A genuine file can still carry a false caption.');
  return out;
}

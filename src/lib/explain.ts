import type { Analysis } from './forensics/types';
import { CLASSIFICATION_LABEL } from './forensics/types';
import { THRESHOLDS } from './forensics/verdict';

export const SUGGESTED = ['Why did it get this result?', 'How sure is this?', 'Do the detectors agree?', 'What do the Content Credentials say?', 'What does the metadata show?', 'What should I check next?'];

const pct = (n: number) => `${Math.round(n * 100)}%`;

/** Answers from the saved evidence using fixed rules. It is not a language model and is labelled that way. */
export function answer(q: string, a: Analysis): string {
  const t = q.toLowerCase();
  const done = a.models.filter((m) => m.status === 'completed');
  const others = a.models.filter((m) => m.status !== 'completed');
  if (/credential|c2pa|provenance|sign(ed|ature)/.test(t))
    return [a.provenance.summary, a.provenance.issues.length ? `Checks that raised a problem: ${a.provenance.issues.map((i) => i.code).join(', ')}.` : '', 'Valid credentials show who signed a file and that it has not changed since. They do not show that what it depicts is true.'].filter(Boolean).join('\n\n');
  if (/metadata|exif|camera|gps|taken/.test(t))
    return a.metadata.flags.length || a.metadata.entries.length ? `${a.metadata.entries.length} fields were read.\n\n${a.metadata.flags.map((f) => `• ${f.text}`).join('\n')}` : 'No metadata was found in this file.';
  if (/next|should i|recommend|verify/.test(t)) return a.nextSteps.map((s, i) => `${i + 1}. ${s}`).join('\n');
  if (/agree|disagree|consensus|conflict|detector|model/.test(t)) {
    if (!done.length) return `No detector finished.\n\n${others.map((m) => `• ${m.name}: ${m.detail}`).join('\n')}`;
    const list = done.map((m) => `• ${m.name} (${m.detects.toLowerCase()}): ${pct(m.score!)} synthetic${m.caveat ? ` (${m.caveat})` : ''}`).join('\n');
    const hi = done.some((m) => m.score! >= THRESHOLDS.high);
    const lo = done.some((m) => m.score! <= THRESHOLDS.low);
    const verdict = done.length < 2 ? 'Only one detector finished, so there is nothing to compare it with.' : hi && lo ? 'They disagree. Each one was trained to find something different, so this can happen without either being broken.' : 'They do not contradict each other.';
    return `${list}\n\n${verdict}${others.length ? `\n\nNot run:\n${others.map((m) => `• ${m.name}: ${m.detail}`).join('\n')}` : ''}`;
  }
  if (/sure|certain|accura|confiden|trust|wrong|limit|proof|prove|real|fake/.test(t)) return `Not certain. A detector score is one model’s opinion, not the chance that the file is fake.\n\n${a.limitations.map((l) => `• ${l}`).join('\n')}`;
  if (/heat ?map|ela|noise|compress|frequen|spectr|region|measure/.test(t)) return a.measurements.map((m) => `• ${m.label}: ${m.value}. ${m.explanation}`).join('\n');
  if (/frame|second|when|timestamp|segment|where/.test(t)) {
    const odd = [...a.timeline.filter((x) => x.outlier).map((x) => `• ${x.t.toFixed(1)} s: ${x.outlier}`), ...a.segments.filter((x) => x.outlier).map((x) => `• ${x.start.toFixed(1)} to ${x.end.toFixed(1)} s: ${x.outlier}`)];
    return odd.length ? odd.join('\n') : a.kind === 'image' ? 'This is a still image, so it has no timeline.' : 'No sampled frame or segment stood out from the rest.';
  }
  if (/why|result|explain|summar|what|how/.test(t)) return `Result: ${CLASSIFICATION_LABEL[a.classification]}.\n\n${a.reasons.map((r) => `• ${r}`).join('\n')}`;
  return 'I can only answer from this file’s saved evidence. Try asking about the result, the detectors, the metadata, the Content Credentials, the measurements or what to do next.';
}

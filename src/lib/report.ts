import type { Analysis } from './forensics/types';
import { CLASSIFICATION_LABEL } from './forensics/types';
import { THRESHOLDS } from './forensics/verdict';
import { sha256Hex } from './forensics/hash';
import type { Investigation } from './store';

export interface ReportContent {
  format: 'truthlens-report/1';
  reportId: string;
  investigationRef: string | null;
  generatedAt: string;
  engine: string;
  analyses: ReturnType<typeof evidenceOf>[];
}
export interface ReportSeal {
  status: 'sealed' | 'unsealed';
  verificationId?: string;
  issuedAt?: string;
  reason?: string;
}
export interface ReportFile {
  content: ReportContent;
  contentHash: string;
  seal: ReportSeal;
}

/** JSON with sorted keys, so the same content always gives the same hash. */
export function canonical(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map((x) => canonical(x === undefined ? null : x)).join(',')}]`;
  if (v && typeof v === 'object')
    return `{${Object.entries(v)
      .filter(([, x]) => x !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([k, x]) => `${JSON.stringify(k)}:${canonical(x)}`)
      .join(',')}}`;
  return JSON.stringify(v) ?? 'null';
}

/** Everything that was measured, without pictures of the media. */
export function evidenceOf(a: Analysis) {
  return {
    analysisId: a.id,
    kind: a.kind,
    analysedAt: a.createdAt,
    engine: a.engine,
    file: a.file,
    classification: a.classification,
    reasons: a.reasons,
    models: a.models,
    thresholds: THRESHOLDS,
    provenance: a.provenance,
    metadata: a.metadata,
    measurements: a.measurements,
    regions: a.regions,
    faces: a.faces,
    timeline: a.timeline.map(({ thumb: _thumb, ...t }) => t),
    segments: a.segments,
    warnings: a.warnings,
    limitations: a.limitations,
    nextSteps: a.nextSteps,
  };
}

export async function buildReport(analyses: Analysis[], c?: Investigation | null): Promise<ReportFile> {
  const id = crypto.randomUUID();
  const content: ReportContent = {
    format: 'truthlens-report/1',
    reportId: `RPT-${id.slice(0, 8).toUpperCase()}`,
    investigationRef: c?.ref ?? null,
    generatedAt: new Date().toISOString(),
    engine: analyses[0]?.engine ?? '',
    analyses: analyses.map(evidenceOf),
  };
  // Round-trip first, so the hash matches what a reader of the saved file will compute.
  const clean = JSON.parse(JSON.stringify(content)) as ReportContent;
  const contentHash = await sha256Hex(canonical(clean));
  return { content: clean, contentHash, seal: await requestSeal(contentHash) };
}

async function requestSeal(contentHash: string): Promise<ReportSeal> {
  try {
    const r = await fetch('/api/reports', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ contentHash }) });
    const j = await r.json();
    if (r.ok) return { status: 'sealed', verificationId: j.verificationId, issuedAt: j.issuedAt };
    return { status: 'unsealed', reason: j.error ?? 'The seal service refused the request.' };
  } catch {
    return { status: 'unsealed', reason: 'The seal service could not be reached.' };
  }
}

export function download(name: string, data: Blob | string, type = 'application/json') {
  const url = URL.createObjectURL(typeof data === 'string' ? new Blob([data], { type }) : data);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Quote every cell, and defuse values a spreadsheet would run as a formula. */
export function toCsv(rows: (string | number | undefined | null)[][]): string {
  return rows
    .map((r) =>
      r
        .map((v) => {
          const s = String(v ?? '');
          return `"${(typeof v === 'string' && /^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replaceAll('"', '""')}"`;
        })
        .join(','),
    )
    .join('\r\n');
}

export const analysesCsv = (list: Analysis[]) =>
  toCsv([
    ['analysis_id', 'file', 'kind', 'type', 'bytes', 'sha256', 'analysed_at', 'result', 'provenance', 'model_scores'],
    ...list.map((a) => [a.id, a.file.name, a.kind, a.file.detectedType, a.file.size, a.file.sha256, a.createdAt, CLASSIFICATION_LABEL[a.classification], a.provenance.status, a.models.filter((m) => m.score !== undefined).map((m) => `${m.name}=${m.score!.toFixed(4)}`).join('; ')]),
  ]);

/** The built-in PDF fonts only cover Latin-1. Replace anything else visibly instead of printing garbage. */
export const pdfSafe = (s: string) =>
  s
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u03c3/g, 'sd')
    .replace(/[^\x20-\x7e\xa0-\xff\n]/g, '?');

export async function reportPdf(r: ReportFile, analyses: Analysis[]): Promise<Blob> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 48;
  const bodyW = W - 2 * M;
  let y = M;
  const need = (h: number) => {
    if (y + h > H - 56) {
      doc.addPage();
      y = M;
    }
  };
  const text = (s: string, o: { size?: number; bold?: boolean; color?: [number, number, number]; x?: number; w?: number; mono?: boolean; gap?: number } = {}) => {
    const { size = 10, bold, color = [30, 41, 59], x = M, w = bodyW - (x - M), mono, gap = 4 } = o;
    const font = () => {
      doc.setFont(mono ? 'courier' : 'helvetica', bold ? 'bold' : 'normal');
      doc.setFontSize(size);
      doc.setTextColor(...color);
    };
    font();
    for (const line of doc.splitTextToSize(pdfSafe(s), w) as string[]) {
      need(size * 1.35);
      font();
      doc.text(line, x, y + size);
      y += size * 1.35;
    }
    y += gap;
  };
  const heading = (s: string) => {
    need(48);
    y += 10;
    text(s, { size: 12.5, bold: true, color: [15, 23, 42], gap: 2 });
    doc.setDrawColor(203, 213, 225);
    doc.line(M, y, W - M, y);
    y += 8;
  };
  const row = (k: string, v: string, mono = false) => {
    need(16);
    const top = y;
    const page = doc.getNumberOfPages();
    text(k, { size: 9, color: [100, 116, 139], w: 130, gap: 0 });
    const after = y;
    y = top;
    text(v, { size: 9, x: M + 140, mono, gap: 0 });
    if (doc.getNumberOfPages() === page) y = Math.max(y, after);
    y += 3;
  };
  const picture = (url: string, maxW: number, maxH: number, x: number) => {
    const p = doc.getImageProperties(url);
    const s = Math.min(maxW / p.width, maxH / p.height);
    doc.addImage(url, x, y, p.width * s, p.height * s);
    return p.height * s;
  };

  doc.setFillColor(31, 79, 216);
  doc.rect(0, 0, W, 84, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('TruthLens AI', M, 42);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.text('Media analysis report', M, 60);
  doc.text(r.content.reportId, W - M, 42, { align: 'right' });
  y = 104;
  row('Generated', r.content.generatedAt);
  if (r.content.investigationRef) row('Investigation', r.content.investigationRef);
  row('Files covered', String(analyses.length));
  row('Report content hash', r.contentHash, true);
  row('Verification ID', r.seal.status === 'sealed' ? r.seal.verificationId! : `Not sealed. ${r.seal.reason ?? ''}`, r.seal.status === 'sealed');
  if (r.seal.issuedAt) row('Sealed at', r.seal.issuedAt);

  analyses.forEach((a, i) => {
    if (i) {
      doc.addPage();
      y = M;
    }
    heading(analyses.length > 1 ? `File ${i + 1}: ${a.file.name}` : 'Result');
    const tone: [number, number, number] = a.classification === 'potentially_manipulated' ? [185, 28, 28] : a.classification === 'no_manipulation_detected' ? [4, 120, 87] : [161, 98, 7];
    text(CLASSIFICATION_LABEL[a.classification], { size: 16, bold: true, color: tone });
    a.reasons.forEach((s) => text(`- ${s}`));
    if (a.thumb) {
      need(170);
      y += 4;
      y += picture(a.thumb, 230, 160, M) + 10;
    }
    heading('File');
    row('Name', a.file.name);
    row('Type and size', `${a.file.detectedType}, ${a.file.size.toLocaleString('en-US')} bytes`);
    if (a.file.width) row('Dimensions', `${a.file.width} x ${a.file.height}`);
    if (a.file.duration) row('Duration', `${a.file.duration.toFixed(2)} s`);
    row('SHA-256', a.file.sha256, true);
    row('Analysed', `${a.createdAt} (${(a.durationMs / 1000).toFixed(1)} s, ${a.engine})`);
    a.warnings.forEach((w) => row('Warning', w));

    heading('Detection models');
    for (const m of a.models) {
      row(m.name, `${m.status === 'completed' ? `${(m.score! * 100).toFixed(1)}% synthetic. ${m.caveat ? `Note: ${m.caveat}. ` : ''}` : `${m.status === 'skipped' ? 'Not run. ' : 'Failed. '}`}${m.detail}`);
      row('', `${m.repo}, version ${m.version}, ${m.license}`);
    }
    row('Method', `A score of ${THRESHOLDS.high * 100}% or more counts as potentially manipulated, and ${THRESHOLDS.low * 100}% or less as nothing detected. Anything between, or detectors that disagree, is inconclusive. Signed or embedded declarations in the file take priority.`);

    heading('Provenance (C2PA Content Credentials)');
    text(a.provenance.summary);
    a.provenance.chain.slice(0, 6).forEach((n) => row(n.title, [n.signer && `Signed by ${n.signer}`, n.signedAt, n.generator, n.actions.map((x) => x.action).join(', ')].filter(Boolean).join(' | ')));
    a.provenance.issues.slice(0, 8).forEach((x) => row(x.code, x.explanation ?? ''));

    heading('Technical measurements');
    a.measurements.forEach((m) => row(m.label, `${m.value}. ${m.explanation}`));
    const odd = [...a.timeline.filter((t) => t.outlier).map((t) => `${t.t.toFixed(1)} s: ${t.outlier}`), ...a.segments.filter((s) => s.outlier).map((s) => `${s.start.toFixed(1)}-${s.end.toFixed(1)} s: ${s.outlier}`)];
    odd.slice(0, 12).forEach((s) => row('Stands out', s));

    if (a.artifacts.length) {
      heading('Visual evidence');
      const cw = (bodyW - 16) / 2;
      for (let k = 0; k < a.artifacts.length; k += 2) {
        need(205);
        const top = y;
        let bottom = y;
        a.artifacts.slice(k, k + 2).forEach((art, j) => {
          y = top;
          const x = M + j * (cw + 16);
          y += picture(art.dataUrl, cw, 150, x) + 4;
          text(art.label, { size: 9, bold: true, x, w: cw, gap: 0 });
          text(art.caption, { size: 8, x, w: cw, color: [100, 116, 139] });
          bottom = Math.max(bottom, y);
        });
        y = bottom + 6;
      }
    }

    if (a.metadata.entries.length || a.metadata.flags.length) {
      heading('Metadata');
      a.metadata.flags.forEach((f) => text(`- ${f.text}`, { size: 9 }));
      a.metadata.entries.slice(0, 30).forEach((e) => row(`${e.group}: ${e.key}`, e.value.slice(0, 200)));
      if (a.metadata.entries.length > 30) text(`${a.metadata.entries.length - 30} more fields are in the JSON export.`, { size: 9 });
    }
    heading('Limitations');
    a.limitations.forEach((s) => text(`- ${s}`, { size: 9 }));
    heading('Recommended next steps');
    a.nextSteps.forEach((s) => text(`- ${s}`, { size: 9 }));
  });

  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('Automated analysis. Not certified evidence, and not proof that media is authentic or fake.', M, H - 28);
    doc.text(`${r.content.reportId}   ${p} / ${pages}`, W - M, H - 28, { align: 'right' });
  }
  return doc.output('blob');
}

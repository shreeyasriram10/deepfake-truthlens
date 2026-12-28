export interface Labelled {
  score: number;
  fake: boolean;
}
export function metrics(rows: Labelled[], threshold: number) {
  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;
  for (const r of rows) {
    const flagged = r.score >= threshold;
    if (r.fake) {
      if (flagged) tp++;
      else fn++;
    } else if (flagged) fp++;
    else tn++;
  }
  const div = (a: number, b: number) => (b ? a / b : null);
  return { tp, fp, tn, fn, precision: div(tp, tp + fp), recall: div(tp, tp + fn), f1: div(2 * tp, 2 * tp + fp + fn), falsePositiveRate: div(fp, fp + tn), accuracy: div(tp + tn, rows.length) };
}

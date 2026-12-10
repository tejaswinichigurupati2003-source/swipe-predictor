export const CSV_MAX_ROWS = 5000;

export interface Prediction {
  rubricVersion: string;
  totalSec: number;
  survival: number[]; // modeled survival 0-100, index = second
  dropoffs: { start: number; end: number }[];
  createdAt: string;
}
export interface ActualPoint { t: number; retention: number } // retention 0-100

export interface ValidationReport {
  n: number;
  mae: number | null;
  spearman: number | null;
  precision: number | null;
  recall: number | null;
  f1: number | null;
  timestampErrorSec: number | null;
  actualDrops: number[];
  matched: number;
  notes: string[];
}

const TIME_COLS = ["time", "t", "second", "seconds", "elapsed"];
const RET_COLS = ["retention", "audience_retention", "watch_ratio", "audiencewatchratio"];

// shortcut: splits on every comma (quotes are only stripped, commas inside quotes unsupported); upgrade if real exports need it
const cells = (line: string): string[] => line.split(",").map((c) => c.trim().replace(/^"(.*)"$/, "$1").trim());
const num = (s: string): number => (s === "" ? NaN : Number(s));

export function parseRetentionCsv(text: string): { points: ActualPoint[]; warnings: string[] } {
  const warnings: string[] = [];
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l !== "" && !l.startsWith("#"));
  if (lines.length === 0) throw new Error("CSV is empty");
  const header = cells(lines[0]).map((h) => h.toLowerCase());
  const ti = header.findIndex((h) => TIME_COLS.includes(h));
  const ri = header.findIndex((h) => RET_COLS.includes(h));
  if (ti < 0 || ri < 0) {
    throw new Error(`CSV header needs a time column (${TIME_COLS.join("/")}) and a retention column (${RET_COLS.join("/")})`);
  }
  const rows = lines.slice(1);
  if (rows.length > CSV_MAX_ROWS) throw new Error(`CSV has ${rows.length} rows; maximum is ${CSV_MAX_ROWS}`);
  if (rows.length < 5) throw new Error(`CSV needs at least 5 data rows, found ${rows.length}`);

  const points: ActualPoint[] = [];
  rows.forEach((line, i) => {
    const c = cells(line);
    const t = num(c[ti] ?? "");
    const retention = num(c[ri] ?? "");
    if (!Number.isFinite(t)) throw new Error(`Non-numeric time at data row ${i + 1}: "${c[ti] ?? ""}"`);
    if (!Number.isFinite(retention)) throw new Error(`Non-numeric retention at data row ${i + 1}: "${c[ri] ?? ""}"`);
    if (points.length && t <= points[points.length - 1].t) throw new Error(`Time is not increasing at data row ${i + 1}`);
    points.push({ t, retention });
  });

  if (points.every((p) => p.retention <= 1.5)) {
    for (const p of points) p.retention *= 100;
    warnings.push("Retention values were all <= 1.5, treated as ratios and multiplied by 100");
  }
  const bad = points.findIndex((p) => p.retention < 0 || p.retention > 150);
  if (bad >= 0) throw new Error(`Retention ${points[bad].retention} at data row ${bad + 1} is outside 0..150`);
  if (/^#.*synthetic/im.test(text)) warnings.push("Input is marked SYNTHETIC: not real audience data");
  return { points, warnings };
}

function rank(v: number[]): number[] {
  const idx = v.map((_, i) => i).sort((a, b) => v[a] - v[b]);
  const r = new Array<number>(v.length);
  for (let i = 0; i < idx.length; ) {
    let j = i;
    while (j + 1 < idx.length && v[idx[j + 1]] === v[idx[i]]) j++;
    for (let k = i; k <= j; k++) r[idx[k]] = (i + j) / 2 + 1;
    i = j + 1;
  }
  return r;
}

function spearman(a: number[], b: number[]): number | null {
  if (a.length < 3) return null;
  const x = rank(a), y = rank(b);
  const mx = x.reduce((s, v) => s + v, 0) / x.length;
  const my = y.reduce((s, v) => s + v, 0) / y.length;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < x.length; i++) {
    sxy += (x[i] - mx) * (y[i] - my);
    sxx += (x[i] - mx) ** 2;
    syy += (y[i] - my) ** 2;
  }
  return sxx === 0 || syy === 0 ? null : sxy / Math.sqrt(sxx * syy);
}

function resample(points: ActualPoint[], end: number): number[] {
  const out: number[] = [];
  let j = 0;
  for (let s = 0; s <= end; s++) {
    while (j < points.length - 2 && points[j + 1].t <= s) j++;
    const a = points[j], b = points[Math.min(j + 1, points.length - 1)];
    // clamps before the first point (flat extrapolation)
    if (s <= a.t || b.t === a.t) out.push(a.retention);
    else out.push(a.retention + ((b.retention - a.retention) * (s - a.t)) / (b.t - a.t));
  }
  return out;
}

export function validate(
  pred: Prediction,
  points: ActualPoint[],
  opts: { dropThresholdPts?: number; matchWindowSec?: number } = {},
): ValidationReport {
  const thr = opts.dropThresholdPts ?? 4;
  const win = opts.matchWindowSec ?? 5;
  const notes = [
    "These are comparison metrics on this one video only; they are not an accuracy claim and do not generalise.",
  ];
  const empty = (extra: string): ValidationReport => ({
    n: 0, mae: null, spearman: null, precision: null, recall: null, f1: null,
    timestampErrorSec: null, actualDrops: [], matched: 0, notes: [...notes, extra],
  });
  if (points.length < 2 || pred.survival.length === 0) return empty("Not enough data to compare");

  const end = Math.min(Math.floor(Math.min(pred.totalSec, points[points.length - 1].t)), pred.survival.length - 1);
  const act = resample(points, end);
  const pr = pred.survival.slice(0, end + 1);
  if (act[0] <= 0 || pr[0] <= 0) return empty("First value is zero, cannot normalise to 100 at t=0");
  const A = act.map((v) => (v / act[0]) * 100);
  const P = pr.map((v) => (v / pr[0]) * 100);
  const n = A.length;

  const mae = A.reduce((s, v, i) => s + Math.abs(v - P[i]), 0) / n;
  const rho = spearman(P, A);
  if (rho === null) notes.push("Spearman undefined (fewer than 3 points or a constant series)");

  // 3-second centered smoothing (edges use the available window)
  const sm = A.map((_, i) => {
    const w = A.slice(Math.max(0, i - 1), i + 2);
    return w.reduce((s, v) => s + v, 0) / w.length;
  });
  const actualDrops: number[] = [];
  let lastQual = -10;
  for (let s = 1; s < n; s++) {
    if (sm[s - 1] - sm[s] >= thr) {
      // merge into the previous drop if within 2 s of its latest qualifying second
      if (s - lastQual > 2) actualDrops.push(s);
      lastQual = s;
    }
  }

  const mids = pred.dropoffs.map((d) => (d.start + d.end) / 2);
  const pairs: { p: number; a: number; d: number }[] = [];
  mids.forEach((m, p) => actualDrops.forEach((x, a) => {
    const d = Math.abs(m - x);
    if (d <= win) pairs.push({ p, a, d });
  }));
  pairs.sort((x, y) => x.d - y.d);
  const usedP = new Set<number>(), usedA = new Set<number>();
  const errs: number[] = [];
  for (const q of pairs) {
    if (usedP.has(q.p) || usedA.has(q.a)) continue;
    usedP.add(q.p); usedA.add(q.a); errs.push(q.d);
  }
  const matched = errs.length;
  const precision = mids.length ? matched / mids.length : null;
  const recall = actualDrops.length ? matched / actualDrops.length : null;
  const f1 = precision === null || recall === null ? null : precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);
  if (actualDrops.length === 0) notes.push("No actual drop-offs found");
  if (mids.length === 0) notes.push("No predicted drop-offs");

  return {
    n, mae, spearman: rho, precision, recall, f1,
    timestampErrorSec: matched ? errs.reduce((s, v) => s + v, 0) / matched : null,
    actualDrops, matched, notes,
  };
}

export const SYNTHETIC_FIXTURE_CSV = `# SYNTHETIC example data: not from a real video. Synthetic fixture: not empirical validation.
time,retention
0,100
5,92
10,85
15,60
20,55
25,52
30,40
`;

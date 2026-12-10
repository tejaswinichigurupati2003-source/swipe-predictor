import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRetentionCsv, validate, CSV_MAX_ROWS, SYNTHETIC_FIXTURE_CSV } from "../lib/validate.ts";
import type { Prediction } from "../lib/validate.ts";

const near = (a: number | null, b: number, eps = 1e-9) => {
  assert.ok(a !== null && Math.abs(a - b) < eps, `${a} !~ ${b}`);
};
const pred = (survival: number[], dropoffs: { start: number; end: number }[] = []): Prediction => ({
  rubricVersion: "t", totalSec: survival.length - 1, survival, dropoffs, createdAt: "2026-01-01",
});
const pts = (v: number[]) => v.map((retention, t) => ({ t, retention }));

test("parse scales ratios and warns", () => {
  const { points, warnings } = parseRetentionCsv("Time,Watch_Ratio\n0,1\n1,0.9\n2,0.8\n3,0.7\n4,0.6\n");
  assert.equal(points.length, 5);
  near(points[1].retention, 90);
  assert.equal(warnings.length, 1);
});

test("parse handles CRLF, quotes, comments, blank lines", () => {
  const csv = '# note\r\n\r\n"seconds","Retention"\r\n"0","100"\r\n1,90\r\n2,80\r\n3,70\r\n4,60\r\n';
  const { points } = parseRetentionCsv(csv);
  assert.deepEqual(points[4], { t: 4, retention: 60 });
});

test("parse rejects invalid input", () => {
  assert.throws(() => parseRetentionCsv(""), /empty/);
  assert.throws(() => parseRetentionCsv("# only\n\n"), /empty/);
  assert.throws(() => parseRetentionCsv("a,b\n0,1\n"), /header/);
  assert.throws(() => parseRetentionCsv("time,retention\n0,100\n1,90\n"), /at least 5/);
  assert.throws(() => parseRetentionCsv("time,retention\n0,100\n1,90\n3,80\n2,70\n4,60\n"), /not increasing/);
  assert.throws(() => parseRetentionCsv("time,retention\n0,100\nx,90\n2,80\n3,70\n4,60\n"), /time/);
  assert.throws(() => parseRetentionCsv("time,retention\n0,100\n1,abc\n2,80\n3,70\n4,60\n"), /retention/);
  assert.throws(() => parseRetentionCsv("time,retention\n0,100\n1,90\n2,80\n3,70\n4,200\n"), /outside/);
  const big = "time,retention\n" + Array.from({ length: CSV_MAX_ROWS + 1 }, (_, i) => `${i},50`).join("\n");
  assert.throws(() => parseRetentionCsv(big), /maximum/);
});

test("fixture parses and is flagged synthetic", () => {
  const { points, warnings } = parseRetentionCsv(SYNTHETIC_FIXTURE_CSV);
  assert.equal(points.length, 7);
  assert.ok(warnings.some((w) => /SYNTHETIC/.test(w)));
});

test("perfect prediction: MAE 0, spearman 1", () => {
  const s = [100, 90, 80, 70, 60, 50, 40, 30, 20, 10];
  const r = validate(pred(s), pts(s));
  assert.equal(r.n, 10);
  near(r.mae, 0);
  near(r.spearman, 1);
  assert.ok(r.notes[0].includes("this one video only"));
});

test("anti-correlated prediction gives negative spearman", () => {
  const act = [100, 90, 80, 70, 60, 50];
  const r = validate(pred([100, 110, 120, 130, 140, 150]), pts(act));
  near(r.spearman, -1);
});

test("drop matching on a hand-built example", () => {
  // actual: 100 (t0-9), 70 (t10-24), 40 (t25-40); smoothed drops cluster at 9 and 24
  const act = Array.from({ length: 41 }, (_, t) => (t < 10 ? 100 : t < 25 ? 70 : 40));
  // predicted mids 10 (->9, err 1), 21 (->24, err 3), 37 (unmatched)
  const p = pred(act, [{ start: 8, end: 12 }, { start: 20, end: 22 }, { start: 35, end: 39 }]);
  const r = validate(p, pts(act));
  assert.deepEqual(r.actualDrops, [9, 24]);
  assert.equal(r.matched, 2);
  near(r.precision, 2 / 3);
  near(r.recall, 1);
  near(r.f1, 0.8);
  near(r.timestampErrorSec, 2);
});

test("nulls and honest notes when no drops", () => {
  const flat = Array.from({ length: 10 }, () => 100);
  const r = validate(pred(flat), pts(flat));
  assert.deepEqual(r.actualDrops, []);
  assert.equal(r.precision, null);
  assert.equal(r.recall, null);
  assert.equal(r.f1, null);
  assert.equal(r.timestampErrorSec, null);
  assert.equal(r.spearman, null);
  assert.ok(r.notes.includes("No actual drop-offs found"));
});

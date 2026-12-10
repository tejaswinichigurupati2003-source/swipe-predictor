import test from "node:test";
import assert from "node:assert/strict";
import { analyze } from "../lib/score.ts";
import { rewrite } from "../lib/rewrite.ts";
import { STRONG, WEAK } from "../lib/samples.ts";

const ok = (n: number) => Number.isInteger(n) && n >= 0 && n <= 100;

test("scores in range, timeline continuous, deterministic", () => {
  const a = analyze(STRONG), b = analyze(STRONG);
  assert.deepEqual(a, b);
  [...Object.values(a.scores), ...Object.values(a.dims), ...a.heat].forEach((n) => assert.ok(ok(n), String(n)));
  a.beats.forEach((x, i) => { assert.ok(x.end > x.start); if (i) assert.equal(x.start, a.beats[i - 1].end); });
  assert.equal(a.heat.length, Math.ceil(a.totalSec));
});
test("strong script beats weak script on hook, retention, cliffhanger", () => {
  const s = analyze(STRONG).scores, w = analyze(WEAK).scores;
  assert.ok(s.hook > w.hook && s.retention > w.retention && s.cliffhanger > w.cliffhanger, JSON.stringify({ s, w }));
});
test("weak script has drop-offs with reasons, pattern and refs that exist", () => {
  const a = analyze(WEAK);
  assert.ok(a.dropoffs.length > 0);
  a.dropoffs.forEach((d) => { assert.ok(d.reason && d.fix && d.pattern); d.refs.forEach((r) => assert.match(r.url, /youtube\.com\/watch\?v=[\w-]{11}(&t=\d+s)?$/)); });
});
test("rule-based rewrite re-scores with the same scorer", async () => {
  const r = await rewrite(WEAK, "rules");
  assert.deepEqual(r.after, analyze(r.script));
});
test("empty script throws", () => assert.throws(() => analyze("  \n ")));

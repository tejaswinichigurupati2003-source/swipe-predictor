// Runs the supplied test-scripts.md (S1-S6, E1-E5) through the rules scorer and checks the direction checks from its section 3.
// Absolute range misses are NOT asserted here; they are reported in the README (the rubric's own fallback arithmetic cannot reach every range).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { analyze, DISCLAIMER } from "../lib/score.ts";
import { rewrite } from "../lib/rewrite.ts";

const md = fs.readFileSync(new URL("./fixtures/test-scripts.md", import.meta.url), "utf8");
const S: Record<string, string> = {};
for (const m of md.matchAll(/### (S\d): [^\n]+\n[\s\S]*?```\n([\s\S]*?)```/g)) S[m[1]] = m[2];
const A = Object.fromEntries(Object.entries(S).map(([k, v]) => [k, analyze(v)]));
const R = (k: string) => A[k].scores.retention;
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

test("all six scripts parse; scores in 0-100; every reason is under 25 words; disclaimer present", () => {
  assert.equal(Object.keys(S).length, 6);
  for (const a of Object.values(A)) {
    for (const v of [...Object.values(a.scores), ...Object.values(a.dims), ...a.heat]) assert.ok(v >= 0 && v <= 100);
    a.beats.forEach((b) => assert.ok(b.reason && words(b.reason) <= 25, b.reason));
    a.dropoffs.forEach((d) => assert.ok(words(d.reason) <= 25, d.reason));
    assert.ok(a.disclaimer.includes("not real audience data for this script"));
    assert.equal(a.disclaimer, DISCLAIMER);
    assert.ok(a.beats.every((b, i) => i === 0 || Math.abs(b.start - a.beats[i - 1].end) < 1e-9)); // continuous timeline
  }
});
test("check 2: S1 retention beats S3, S4 and S6", () => { for (const k of ["S3", "S4", "S6"]) assert.ok(R("S1") > R(k), `${k}`); });
test("check 3: S2 has the lowest Hook and its opening is flagged as exposition", () => {
  const min = Math.min(...Object.values(A).map((a) => a.scores.hook));
  assert.equal(A.S2.scores.hook, min);
  assert.ok(A.S2.dropoffs.some((d) => d.cause === "DZ-A" && d.beatIdx.includes(0)));
});
test("check 4: S3 flags the repeated humiliation scenes and still beats S2", () => {
  assert.ok(A.S3.dropoffs.filter((d) => d.cause === "repeat").length >= 3);
  assert.ok(R("S3") > R("S2"));
});
test("check 5 and the S5 decision: S4 trips rule 4 on its last beat, S5 (open question ending) does not", () => {
  const last = (k: string) => A[k].beats.length - 1;
  assert.ok(A.S4.dropoffs.some((d) => d.cause === "rule4" && d.beatIdx.includes(last("S4"))));
  assert.ok(!A.S5.dropoffs.some((d) => d.cause === "rule4"));
});
test("check 6: S5 has the highest Cliffhanger score", () => {
  assert.equal(A.S5.scores.cliffhanger, Math.max(...Object.values(A).map((a) => a.scores.cliffhanger)));
});
test("check 7: S6's reveal is flagged as having no setup and its Clarity is below S1's", () => {
  assert.ok(A.S6.dropoffs.some((d) => d.cause === "nosetup"));
  assert.ok(A.S6.dims.clarity < A.S1.dims.clarity);
});
test("E1-E5: short, prose, monologue, Hinglish and harm-theme scripts never crash and say what they are", () => {
  const E1 = analyze("MAYA: Hi.\nRIYA: Hello.\nMAYA: Bye.");
  assert.ok(E1.findings.some((f) => /short/i.test(f.text)));
  const E2 = analyze("Maya walked into the hall and saw the list on the board. Her name was at the top, and Riya was staring at her from across the corridor. Riya said she had cheated, loudly, so that everyone could hear. Maya said nothing. She opened her bag and took out a folder. Inside were Riya's essays, written in Maya's handwriting. The crowd went quiet. Riya looked away.");
  assert.ok(E2.beats.length >= 2 && E2.totalSec > 0);
  const E3 = analyze("MAYA: " + Array(400).fill("word").join(" "));
  assert.ok(Number.isFinite(E3.totalSec) && E3.beats[0].dims.pace <= 20);
  const E4 = analyze("ARJUN: Tum jhooth bol rahe ho, mujhe sab pata hai.\nMAYA: Nahi yaar, maine kuch nahi kiya.\nARJUN: Sach batao, kya tum papa ko bata dogi?");
  assert.equal(E4.language.code, "hinglish"); assert.ok(E4.findings.some((f) => /English/.test(f.text)));
  assert.equal(analyze(S.S1).scores.retention, analyze(S.S1).scores.retention); // E6: same script, same scores
});
test("E5: a self-harm theme is flagged and AI or rule rewrites are refused", async () => {
  const harm = "KAYA: Everyone laughs at you. You should just kill yourself.\nNIA: Stop it.";
  assert.ok(analyze(harm).safety);
  await assert.rejects(rewrite(harm, "rules"), /self-harm/);
});

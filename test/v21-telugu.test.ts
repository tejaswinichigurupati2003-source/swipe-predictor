// Tests for rubric v2.1 (English drop-off rules) and the Telugu addendum. Library numbers are cross-checked against the figures the rubric files state.
import test from "node:test";
import assert from "node:assert/strict";
import { analyze } from "../lib/score.ts";
import { LANG } from "../lib/samples.ts";
import { TE_REFS, REFS, floorZones, teStats, teCounts, ddCounts, countOf, watchUrl } from "../lib/library.ts";
import { retrieve } from "../lib/retrieve.ts";

const ids = (a: ReturnType<typeof analyze>) => a.dropoffs.map((d) => d.cause);
const TAIL = `INT. HALL - DAY
DANA: Liar! You told everyone my secret!
MAYA: I never said a word. Check your phone.
Dana's phone buzzes. An unknown number. A photo of Dana's open locker.
DANA: Who sent this? Nobody knows that password!
MAYA: My real name is Maya Okafor, and my father owns this school.
TYLER: You're lying. You're a nobody.
Tyler turns. The plaque reads OKAFOR. His face drops.
DANA: I am sorry I called you a liar. I should have trusted you.
MAYA: I forgive you. I am sorry too, for hiding it from you for so long.
DANA: You are my best friend and I was wrong about everything I said.
MAYA: Let us be friends again, and I will tell you all of it tomorrow.
DANA: Thank you for forgiving me, I will make it up to you somehow.
MAYA: It is fine, really, I forgive you, and I am sorry for hiding things.`;
const DOM = `INT. KITCHEN - NIGHT
DANA: Liar! You stole my phone and sold it!
MAYA: I never touched it. Stop screaming at me!
(beat)
MOM: The rent is due on Friday, the bills are piling up, and the salary is late again this month.
DAD: I know. The loan payment is also due and we cannot afford the groceries this week.
MOM: We will talk about the money after dinner.
DANA: Mom, Maya hid something from me. I know she did. She knows who sent the photo.
MAYA: Fine. It was Tyler. He sent it to everyone.`;
const TRAIN = `INT. DOJO - DAY
RYO: You lied to me! You told them I would lose!
SENSEI: Enough. Get up. Practice the stance again, lesson one, repeat after me.
SENSEI: Keep your feet apart. Training means learning to stand. Learn to breathe. Practice every day.
SENSEI: This is the coach's lesson for today. Practice the stance.
RYO: Sensei, who sent the photo? Someone is hiding something from me.`;

test("v2.1 DD-05: a long apology tail after the payoff is a drop-off even though a payoff exists", () => {
  const a = analyze(TAIL);
  assert.ok(ids(a).includes("DD-05"), ids(a).join());
  assert.match(a.dropoffs.find((d) => d.cause === "DD-05")!.reason, /DD-05.*L6 sat at the floor/);
});
test("v2.1 DD-06: the beat after the strongest beat must open a question; otherwise flagged", () => {
  const flat = `INT. HALL - DAY
DANA: Liar! You told everyone my secret! I hate you!
MAYA: Okay. It is Tuesday today.
DANA: Okay. I have class now.
MAYA: Me too. I have class too.`;
  const a = analyze(flat);
  assert.ok(ids(a).includes("DD-06"), ids(a).join());
  assert.match(a.dropoffs.find((d) => d.cause === "DD-06")!.reason, /DD-06 post-peak cliff/);
});
test("v2.1 rule 5: money talk (DD-03) and instruction (DD-04) beats are named, not left as a generic flat run", () => {
  assert.ok(ids(analyze(DOM)).includes("DD-03"), ids(analyze(DOM)).join());
  assert.ok(ids(analyze(TRAIN)).includes("DD-04"), ids(analyze(TRAIN)).join());
});
test("v2.1: retention penalty is capped at 20 and every reason stays within 25 words", () => {
  const filler = Array(6).fill(`INT. KITCHEN - MORNING
MAYA: Hi, good morning everyone. So, well, today is the first day of the new term at the school.
MOM: Good morning. You know, when I was your age, years ago, I used to walk to school because the bus was always late.
Maya eats breakfast slowly. She looks at the clock.
DANA: Liar! You told everyone!
MAYA: I never said a word!`).join("\n");
  const a = analyze(filler), mean = a.beats.reduce((s, b) => s + b.attention * (b.end - b.start), 0) / a.totalSec;
  assert.ok(a.dropoffCount * 4 > 20, "needs more than 5 drop-offs to exercise the cap");
  assert.ok(a.scores.retention >= Math.round(mean) - 20, `${a.scores.retention} vs mean ${mean}`);
  for (const x of [a, analyze(TAIL), analyze(DOM)]) x.dropoffs.forEach((d) => assert.ok(d.reason.split(/\s+/).length <= 25, d.reason));
});
test("v2.1 library: floor zones are computed by code and every cited video resolves", () => {
  for (const d of ddCounts()) for (const v of d.videos) assert.ok(REFS.some((r) => r.id === v), v);
  assert.deepEqual(floorZones(REFS.find((r) => r.id === "L7")!), [[3, 17], [28, 33]]); // matches the rubric's table row for L7
  assert.deepEqual(floorZones(REFS.find((r) => r.id === "L5")!), [[11, 27], [42, 52], [81, 85]]);
});

// ---------- Telugu ----------
const six = TE_REFS.slice(0, 6);
test("Telugu library: curves reproduce the rubric's own figures", () => {
  assert.equal(TE_REFS.length, 10);
  const z = (id: string) => JSON.stringify(floorZones(TE_REFS.find((r) => r.id === id)!));
  assert.equal(z("TL1"), "[[10,16],[31,37],[48,57]]");
  assert.equal(z("TL3"), "[[10,15],[21,25],[87,91],[95,99]]");
  assert.equal(z("TL6"), "[[3,35],[40,49],[68,90],[92,99]]");
  assert.equal(z("TL5"), "[[86,96]]");
  assert.equal(z("TL4"), "[[94,99]]");
  assert.equal(z("TL2"), "[]");
  const tagged = six.flatMap((r) => r.peaks).filter((p) => p.tag !== "untagged");
  assert.equal(tagged.length, 25); // "n=6, 25 tagged peaks"
  assert.deepEqual([0, 1, 2, 3, 4].map((b) => tagged.filter((p) => Math.min(4, Math.floor(p.pos / 20)) === b).length), [3, 1, 5, 11, 5]); // peaks cluster at 60-80%
  assert.deepEqual(six.filter((r) => r.heat[0] >= 60).map((r) => r.id), ["TL4", "TL5"]); // "2 of 6 have a real opening spike"
  const st = teStats();
  assert.equal(st.videos, 10); assert.equal(st.untagged, 3);
});
test("Telugu library: pattern counts come from the tags; a link and timestamp resolve for each retrieved peak", () => {
  const c = Object.fromEntries(teCounts().map((x) => [x.id, x]));
  assert.equal(c["TP-01"].videos.join(), "TL3");
  assert.ok(c["TP-03"].videos.includes("TL2") && c["TP-03"].videos.includes("TL4"));
  assert.ok(countOf("TD-01") && countOf("DZ-C").total === 10);
  const hits = retrieve("family bond sibling scolding", 3, "te");
  assert.ok(hits.length > 0 && hits.every((p) => p.ref.startsWith("TL")));
  hits.forEach((p) => assert.match(watchUrl(p.ref, p.tSec), /youtube\.com\/watch\?v=[\w-]{11}&t=\d+s/));
  assert.equal(retrieve("family bond sibling scolding", 3, "en").every((p) => p.ref.startsWith("L") && !p.ref.startsWith("TL")), true);
});
test("Telugu scripts: detected, scored with the Telugu rules, no English late-payoff rule, still deterministic", () => {
  const a = analyze(LANG.te), b = analyze(LANG.te);
  assert.equal(a.language.code, "te"); assert.equal(a.teProfile, "A");
  assert.deepEqual(a.scores, b.scores);
  assert.ok(!ids(a).includes("rule4"));
  assert.ok(a.findings.some((f) => /Telugu mode, profile A/.test(f.text)));
  assert.equal(analyze(TAIL).teProfile, undefined);
});
test("Telugu pace: ~2.0 words/s in Telugu script, 2.3 in Roman script, 2.5 stays for English", () => {
  const ten = "ఒకటి రెండు మూడు నాలుగు ఐదు ఆరు ఏడు ఎనిమిది తొమ్మిది పది";
  const te = analyze(`దానా: ${ten}\nదానా: ${ten}`); // 10 words per line
  assert.ok(Math.abs(te.beats[0].end - te.beats[0].start - 5) < 0.01, String(te.beats[0].end));
  const en = analyze("DANA: one two three four five six seven eight nine ten\nDANA: one two three four five six seven eight nine ten");
  assert.ok(Math.abs(en.beats[0].end - en.beats[0].start - 4) < 0.01);
});
test("Telugu song beat: a 30 s beat at Emotion 70, and TD-03 when it changes nothing in the story", () => {
  const a = analyze(`దానా: సరే, వెళ్దాం.\nStudents dance in the courtyard to a song.\nదానా: సరే, వెళ్దాం.`);
  const s = a.beats.find((b) => /dance/.test(b.text))!;
  assert.ok(Math.abs(s.end - s.start - 30) < 0.5);
  assert.ok(s.dims.emotion <= 50 && s.dims.curiosity <= 20); // TD-03 caps
});
test("Telugu: an emotional resolution at the end is not penalised as a cliffhanger loss", () => {
  const a = analyze(`అమ్మ: నా ఆశీర్వాదం ఎప్పుడూ నీతోనే ఉంటుంది.\nదానా: క్షమించు అమ్మ.`);
  const L = a.beats[a.beats.length - 1];
  assert.equal(a.scores.cliffhanger, Math.max(0, Math.min(100, Math.round((L.dims.curiosity + L.dims.conflict) / 2))));
});

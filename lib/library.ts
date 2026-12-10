// Reference library and pattern evidence, transcribed from swipe-pattern-logic.md (DRAFT v0.1).
// Nothing here is measured audience data. Peak/sag notes are hand-read Most Replayed observations.
export type PatternId = "A" | "B" | "C" | "D";

export interface Ref {
  id: string; channel: string; title: string; videoId: string;
  views: string; comments: string; length: string;
  graphChecked: boolean; tagged: "Yes" | "Partly" | "No";
}

const R = (id: string, channel: string, title: string, videoId: string, views: string, comments: string, length: string, graphChecked: boolean, tagged: Ref["tagged"]): Ref =>
  ({ id, channel, title, videoId, views, comments, length, graphChecked, tagged });

// Views/comments read from YouTube on 10 Dec 2026 (per the supplied file).
export const REFS: Ref[] = [
  R("L1", "MSA", "No one has seen my real face", "zyNUr4LWfoc", "75.7M", "46K", "19:21", true, "Partly"),
  R("L2", "Dhar Mann Studios", "Girl WON'T SHOW FACE In SCHOOL", "jcjmuNQ02vE", "45.7M", "31K", "15:17", true, "Partly"),
  R("L3", "Dhar Mann Studios", "Mean Girl Humiliates BALD GIRL", "bk3L1zk14c4", "39.5M", "39K", "8:50", true, "Partly"),
  R("L4", "MSA", "My Brothers won't let me date until 18!", "JNb_qfFYPk4", "38.2M", "16K", "10:56", true, "Yes"),
  R("L5", "Dhar Mann Studios", "15-Year-Old BILLIONAIRE Gets BULLIED In School", "GHqwK-_osLs", "36.2M", "9.7K", "15:14", true, "Yes"),
  R("L6", "MSA", "My Best Friend Found Out I'm A Girl", "1sPxtNejKLE", "21.2M", "5.5K", "14:13", false, "No"),
  R("L7", "Paradigm Showdown", "Bully Doesn't Know Nerd Is A Karate Kid", "vdj710baYDM", "13.7M", "4.8K", "17:22", false, "No"),
  R("L8", "Dhar Mann Studios", "Cheerleader WEARS MASK To Hide Identity", "omRUZSAf3Z4", "11.4M", "5.2K", "17:39", false, "No"),
  R("L9", "Dhar Mann Studios", "Girl SHAMED For Being POOR In School", "MbqJ_VM0c8Q", "5.8M", "2.9K", "18:39", false, "No"),
];
export const watchUrl = (id: string) => `https://www.youtube.com/watch?v=${REFS.find((r) => r.id === id)?.videoId ?? id}`;

export interface Pattern { id: PatternId; name: string; rule: string; writerReason: string; effect: string }
export const PATTERNS: Pattern[] = [
  { id: "A", name: "Hook-then-turn",
    rule: "First conflict beat starts before 15% of runtime and is followed by NEW information before the next conflict beat.",
    effect: "Hook/Conflict up if met. Pace down + repeated_conflict flag if two conflict beats in a row add no new fact.",
    writerReason: "Two conflict beats in a row add no new fact. Add a reaction, hint or consequence before the next one." },
  { id: "B", name: "Reveal timing",
    rule: "A status/identity reveal lands between 20% and 60% of runtime, tied to a scene with conflict. Exposition with no conflict for 8%+ of runtime is a dead zone.",
    effect: "Curiosity/Clarity up for a reveal attached to conflict. Curiosity down + exposition_backstory flag for stand-alone explanation.",
    writerReason: "This stretch explains without conflict. Move one line into a scene with conflict, or cut it." },
  { id: "C", name: "Relationship arc (meet, separate, reunite)",
    rule: "If a relationship is introduced, include at least two of: meet, separation, reunion.",
    effect: "Emotion/Curiosity up per beat present. Cliffhanger up if the last beat is a separation or near-reunion.",
    writerReason: "A relationship is introduced but only one of meet / separation / reunion appears, so nothing makes the viewer wait." },
  { id: "D", name: "Emotional confrontation payoff",
    rule: "At least one direct, plain statement of want or hurt to the person responsible in the final 40% of runtime.",
    effect: "Emotion up. Cliffhanger up if the confrontation is left unresolved at the end.",
    writerReason: "No beat where the lead says plainly what they want or what hurts. Add one in the last third." },
];

export interface Evidence { pattern: PatternId; tag: string; kind: "peak" | "sag"; ref: string; note: string; status: "observed" | "hypothesis" }
// status mirrors the file: #1-#3 peak readings and the #5 chef scene are marked as hypotheses there.
export const EVIDENCE: Evidence[] = [
  { pattern: "A", tag: "first_humiliation", kind: "peak", ref: "L5", note: "Humiliation at ~0:15 drew a replay peak.", status: "observed" },
  { pattern: "A", tag: "first_humiliation", kind: "peak", ref: "L3", note: "Very large opening spike; flat and low after (from title and graph shape).", status: "hypothesis" },
  { pattern: "A", tag: "repeated_conflict", kind: "sag", ref: "L5", note: "Repeated humiliation with no new information sagged.", status: "observed" },
  { pattern: "B", tag: "status_reveal", kind: "peak", ref: "L1", note: "Several later peaks (not yet tied to specific beats).", status: "hypothesis" },
  { pattern: "B", tag: "status_reveal", kind: "peak", ref: "L2", note: "Mid peaks and peaks near the end.", status: "hypothesis" },
  { pattern: "B", tag: "status_reveal", kind: "peak", ref: "L5", note: "Chef scene peak.", status: "hypothesis" },
  { pattern: "B", tag: "exposition_backstory", kind: "sag", ref: "L4", note: "Early illness backstory with no conflict sagged.", status: "observed" },
  { pattern: "B", tag: "slow_buildup", kind: "sag", ref: "L5", note: "Slow build-up before the key moment sagged.", status: "observed" },
  { pattern: "C", tag: "relationship_beat", kind: "peak", ref: "L4", note: "Boy steps in, forced move away, café reunion all peaked.", status: "observed" },
  { pattern: "D", tag: "emotional_confrontation", kind: "peak", ref: "L5", note: "Parents confrontation peaked.", status: "observed" },
];

// Medium only with 2+ distinct videos whose reading is "observed"; never "high" on a 5-graph draft.
export function confidenceOf(ev: Evidence[]): "low" | "medium" {
  return new Set(ev.filter((e) => e.status === "observed").map((e) => e.ref)).size >= 2 ? "medium" : "low";
}

// Computed from the evidence list above. Draft data: tags come from 5 hand-read graphs, so these are coverage counts, not frequencies or causes.
export function patternStats() {
  const eligible = REFS.filter((r) => r.graphChecked).length;
  return PATTERNS.map((p) => {
    const ev = EVIDENCE.filter((e) => e.pattern === p.id);
    const refs = new Set(ev.map((e) => e.ref));
    return { id: p.id, observations: ev.length, distinctRefs: refs.size, observed: ev.filter((e) => e.status === "observed").length,
      hypotheses: ev.filter((e) => e.status === "hypothesis").length, eligible, libraryTotal: REFS.length, coveragePct: Math.round((refs.size / eligible) * 100) };
  });
}

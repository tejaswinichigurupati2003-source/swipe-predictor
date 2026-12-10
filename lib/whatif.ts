// What-if scenarios are deterministic edits fed through the same analyze() pipeline.
import { analyze } from "./score.ts";
import { applyEdits, firstSentences, type Edit } from "./edits.ts";

export const OPS = ["shorter_opening", "earlier_reveal", "less_exposition", "delay_resolution"] as const;
export type Op = (typeof OPS)[number];
export const OP_LABEL: Record<Op, string> = { shorter_opening: "Shorter opening", earlier_reveal: "Earlier revelation", less_exposition: "Reduced exposition", delay_resolution: "Delayed resolution" };
const CLOSING = /\b(?:goodbye|good night|everything(?:'s| is) fine|the end|see you tomorrow|bye)\b/i;

export function whatIf(src: string, op: Op): { script: string; changes: Edit[] } {
  const a = analyze(src), bs = a.beats;
  const edits: Edit[] = [];
  if (op === "shorter_opening") {
    const fc = bs.findIndex((b) => b.dims.conflict >= 45);
    if (fc > 0) bs.slice(0, Math.min(fc, 2)).forEach((b) => edits.push({ i: b.i, text: "", what: `Cut opening beat ${b.i}.`, why: "Start closer to the first conflict." }));
    else { const t = firstSentences(bs[0].text, 10); if (t !== bs[0].text) edits.push({ i: 0, text: t, what: "Shortened the first line.", why: "Faster start." }); }
  } else if (op === "less_exposition") {
    bs.filter((b) => b.tags.includes("exposition_backstory") || (b.kind === "dialogue" && b.text.split(/\s+/).length > 24)).forEach((b) => {
      const t = firstSentences(b.text); if (t !== b.text) edits.push({ i: b.i, text: t, what: `Trimmed beat ${b.i}.`, why: "Reduce exposition." });
    });
  } else if (op === "delay_resolution") {
    bs.slice(-2).filter((b) => CLOSING.test(b.text)).forEach((b) => edits.push({ i: b.i, text: "", what: `Removed closing line in beat ${b.i}.`, why: "Leave tension unresolved at the end." }));
  } else {
    const r = bs.find((b) => b.tags.includes("status_reveal")), fc = bs.findIndex((b) => b.dims.conflict >= 45);
    const target = Math.max(1, fc + 1);
    if (r && r.i > target) {
      const order = bs.filter((b) => b.i !== r.i); order.splice(target, 0, r);
      return { script: order.map((b) => (b.kind === "dialogue" ? `${b.speaker}: ${b.text}` : b.text)).join("\n"), changes: [{ i: r.i, text: r.text, what: `Moved the reveal from beat ${r.i} to beat ${target}.`, why: "Earlier revelation. Check continuity: the line now precedes some of its setup." }] };
    }
  }
  return { script: applyEdits(bs, edits) || src, changes: edits };
}

// Per-beat edits: the unit the user accepts or rejects. Speakers are never editable, so character names are preserved by construction.
import type { Beat } from "./score.ts";
export interface Edit { i: number; text: string; what: string; why: string } // text "" = remove the beat
export function applyEdits(beats: Pick<Beat, "i" | "kind" | "speaker" | "text">[], edits: Edit[]): string {
  const m = new Map(edits.map((e) => [e.i, e.text.trim()]));
  return beats.map((b) => (m.has(b.i) ? { ...b, text: m.get(b.i)! } : b)).filter((b) => b.text)
    .map((b) => (b.kind === "dialogue" ? `${b.speaker}: ${b.text}` : b.text)).join("\n");
}
export const firstSentences = (t: string, max = 14) => {
  const out: string[] = [];
  for (const s of t.split(/(?<=[.!?।])\s+/)) { if (out.join(" ").split(/\s+/).length + s.split(/\s+/).length > max && out.length) break; out.push(s); }
  return out.join(" ");
};

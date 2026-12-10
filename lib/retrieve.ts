// BM25 over the verified evidence notes (lib/library.ts only). Returns the closest RECORDED observations for a flagged beat;
// the library holds notes, not scene text, so these are comparable observations, not comparable scenes.
import { EVIDENCE, type Evidence, type PatternId } from "./library.ts";

const tok = (s: string) => (s.toLowerCase().match(/[a-z]{3,}/g) || []);
const docs = EVIDENCE.map((e) => ({ e, t: tok(`${e.tag.replace(/_/g, " ")} ${e.note} ${e.kind === "sag" ? "sag dropoff dead zone" : "peak replay"}`) }));
const avg = docs.reduce((s, d) => s + d.t.length, 0) / docs.length;
const df = new Map<string, number>();
docs.forEach((d) => new Set(d.t).forEach((w) => df.set(w, (df.get(w) || 0) + 1)));

export function retrieve(query: string, pattern: PatternId, k = 3): Evidence[] {
  const q = tok(query), N = docs.length;
  return docs.map((d) => {
    let s = 0;
    for (const w of new Set(q)) {
      const f = d.t.filter((x) => x === w).length;
      if (f) s += Math.log(1 + (N - (df.get(w) || 0) + 0.5) / ((df.get(w) || 0) + 0.5)) * ((f * 2.2) / (f + 1.2 * (0.25 + 0.75 * d.t.length / avg)));
    }
    return { e: d.e, s: s > 0 ? s + (d.e.pattern === pattern ? 0.5 : 0) : 0 }; // no term overlap = no result
  }).sort((a, b) => b.s - a.s).slice(0, k).filter((x) => x.s > 0).map((x) => x.e);
}

// BM25 over the recorded peaks in lib/library.json (note + tag + title). Returns the closest REAL recorded peaks, each with its timestamp.
import { PEAKS, REFS, TE_PEAKS, TE_REFS, type Peak } from "./library.ts";

const tok = (s: string) => (s.toLowerCase().match(/[a-z]{3,}/g) || []);
const index = (peaks: Peak[], refs: typeof REFS) => {
  const docs = peaks.map((p) => ({ p, t: tok(`${p.tag.replace(/_/g, " ")} ${p.note} ${refs.find((r) => r.id === p.ref)!.title}`) }));
  const df = new Map<string, number>();
  docs.forEach((d) => new Set(d.t).forEach((w) => df.set(w, (df.get(w) || 0) + 1)));
  return { docs, df, avg: docs.reduce((s, d) => s + d.t.length, 0) / docs.length };
};
const IDX = { en: index(PEAKS, REFS), te: index(TE_PEAKS, TE_REFS) }; // the two libraries are searched separately

export function retrieve(query: string, k = 3, lib: "en" | "te" = "en"): Peak[] {
  const { docs, df, avg } = IDX[lib], q = new Set(tok(query)), N = docs.length;
  return docs.map((d) => {
    let s = 0;
    for (const w of q) {
      const f = d.t.filter((x) => x === w).length;
      if (f) s += Math.log(1 + (N - (df.get(w) || 0) + 0.5) / ((df.get(w) || 0) + 0.5)) * ((f * 2.2) / (f + 1.2 * (0.25 + 0.75 * d.t.length / avg)));
    }
    return { p: d.p, s };
  }).filter((x) => x.s > 0).sort((a, b) => b.s - a.s || b.p.h - a.p.h).slice(0, k).map((x) => x.p); // no term overlap = no result
}

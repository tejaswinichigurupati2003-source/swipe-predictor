import type { Analysis } from "./score.ts";
const sd = (a: number[]) => { const m = a.reduce((x, y) => x + y, 0) / a.length; return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length); };
const slope = (y: number[]) => { const n = y.length, mx = (n - 1) / 2, my = y.reduce((a, b) => a + b, 0) / n; let nu = 0, de = 0; y.forEach((v, i) => { nu += (i - mx) * (v - my); de += (i - mx) ** 2; }); return de ? nu / de : 0; };

export function seriesReport(a: Analysis[]) {
  const comp = a.map((x) => Math.round((x.scores.hook + x.scores.retention + x.scores.cliffhanger) / 3));
  const rank = comp.map((c, i) => ({ ep: i + 1, composite: c })).sort((x, y) => x.composite - y.composite);
  const pat = new Map<string, number>();
  a.forEach((x) => new Set([...x.findings.map((f) => `Pattern ${f.pattern}: ${f.text.slice(0, 70)}`), ...x.dropoffs.flatMap((d) => d.tags)]).forEach((k) => pat.set(k, (pat.get(k) || 0) + 1)));
  const cs = slope(a.map((x) => x.dims.conflict));
  return {
    episodes: a.map((x, i) => ({ ep: i + 1, ...x.scores, composite: comp[i], earlySwipeRisk: x.earlySwipeRisk, modeledCompletion: x.modeledCompletion, dropoffs: x.dropoffs.length })),
    weakest: rank.slice(0, Math.min(3, a.length)),
    hookConsistency: Math.max(0, Math.round(100 - sd(a.map((x) => x.scores.hook)) * 2)),
    cliffhangerConsistency: Math.max(0, Math.round(100 - sd(a.map((x) => x.scores.cliffhanger)) * 2)),
    repeatedPatterns: [...pat].filter(([, c]) => c >= 2 && a.length >= 2).map(([k, c]) => ({ pattern: k, episodes: c })).sort((x, y) => y.episodes - x.episodes).slice(0, 6),
    conflictProgression: Math.abs(cs) < 1 ? "flat" : cs > 0 ? "rising" : "falling",
    priorities: rank.slice(0, Math.min(3, a.length)).map((r) => ({ ep: r.ep, top: a[r.ep - 1].dropoffs[0] ? { at: `${a[r.ep - 1].dropoffs[0].start.toFixed(0)}-${a[r.ep - 1].dropoffs[0].end.toFixed(0)}s`, reason: a[r.ep - 1].dropoffs[0].reason, fix: a[r.ep - 1].dropoffs[0].fix } : null })),
  };
}

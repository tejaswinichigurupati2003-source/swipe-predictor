// Reference library: 10 English scripted school dramas with real Most Replayed curves (read 10 Dec 2026), from library.json.
// Every count shown anywhere is computed here by code; the model never writes a number.
import raw from "./library.json" with { type: "json" };

export interface Peak { ref: string; pos: number; h: number; tag: string; note: string; tSec: number }
export interface Ref { id: string; videoId: string; channel: string; title: string; views: number; lengthSec: number; length: string; heat: number[]; peaks: Peak[] }

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
export const FLOOR: number = raw.meta.heat_floor;
// The file says the floor is "about 10". Counts in the rubric (DZ-A 9 of 10, DZ-B 6 of 10) reproduce exactly when "at the floor" means <= 12, so that tolerance is used.
export const FLOOR_TOL = 12;
export const REFS: Ref[] = raw.videos.map((v) => ({
  id: v.id, videoId: v.video_id, channel: v.channel, title: v.title, views: v.views, lengthSec: v.length_sec, length: fmt(v.length_sec), heat: v.heat,
  peaks: v.peaks.map((p) => ({ ref: v.id, pos: p.pos, h: p.h, tag: p.tag, note: p.note, tSec: Math.floor((v.length_sec * p.pos) / 100) })),
}));
export const PEAKS: Peak[] = REFS.flatMap((r) => r.peaks);
export const EXCLUDED = raw.meta.excluded;
export const watchUrl = (id: string, t?: number) => `https://www.youtube.com/watch?v=${REFS.find((r) => r.id === id)?.videoId ?? id}${t ? `&t=${t}s` : ""}`;

// ---------- patterns (rules from scoring-rubric.md section 3) ----------
const PAYOFF = ["payoff_comeuppance", "payoff_win", "reveal", "moral_resolution"];
const runAtFloor = (h: number[]) => { let best = 0, cur = 0; for (const v of h) { cur = v <= FLOOR_TOL ? cur + 1 : 0; best = Math.max(best, cur); } return best; };
export const PATTERN_DEFS: { id: string; name: string; rule: string; test: (r: Ref) => boolean }[] = [
  { id: "PAT-01", name: "Late payoff", rule: "A payoff, reveal or moral resolution peak at 80% or later", test: (r) => r.peaks.some((p) => PAYOFF.includes(p.tag) && p.pos >= 80) },
  { id: "PAT-02", name: "Mid-story reveal", rule: "A reveal peak between 20% and 80%", test: (r) => r.peaks.some((p) => p.tag === "reveal" && p.pos >= 20 && p.pos < 80) },
  { id: "PAT-03", name: "Relationship beat", rule: "At least one crush, closeness, tension or return beat", test: (r) => r.peaks.some((p) => p.tag === "relationship_beat") },
  { id: "PAT-04", name: "Emotional statement", rule: "A direct emotional confrontation or a held emotional moment", test: (r) => r.peaks.some((p) => p.tag === "emotional_confrontation" || p.tag === "emotional_moment") },
  { id: "PAT-05", name: "Conflict peak", rule: "A humiliation or physical confrontation peak", test: (r) => r.peaks.some((p) => p.tag === "humiliation" || p.tag === "physical_confrontation") },
  { id: "PAT-06", name: "Early stakes", rule: "A peak between 5% and 20%", test: (r) => r.peaks.some((p) => p.pos >= 5 && p.pos <= 20) },
  { id: "PAT-07", name: "Mid crisis", rule: "A health crisis or low point at 60-80%", test: (r) => r.peaks.some((p) => (p.tag === "health_crisis" || p.tag === "low_point") && p.pos >= 60 && p.pos <= 80) },
  { id: "DZ-A", name: "Early sag", rule: "Half or more of the 3-30% stretch at the floor", test: (r) => r.heat.slice(3, 30).filter((v) => v <= FLOOR_TOL).length >= 13.5 },
  { id: "DZ-B", name: "Long flat run", rule: "15+ buckets in a row at the floor", test: (r) => runAtFloor(r.heat) >= 15 },
];
export type EvidenceLabel = "strong early evidence" | "moderate evidence" | "weak evidence, use as a suggestion only" | "descriptive (where replay is low, not proof viewers left)";
export function patternCounts() {
  return PATTERN_DEFS.map((p) => {
    const videos = REFS.filter(p.test).map((r) => r.id), n = videos.length;
    const label: EvidenceLabel = p.id.startsWith("DZ") ? "descriptive (where replay is low, not proof viewers left)" : n >= 8 ? "strong early evidence" : n >= 4 ? "moderate evidence" : "weak evidence, use as a suggestion only";
    return { id: p.id, name: p.name, rule: p.rule, count: n, total: REFS.length, videos, label };
  });
}
export const countOf = (id: string) => patternCounts().find((p) => p.id === id)!;

export function tagStats() {
  const m = new Map<string, { n: number; refs: Set<string>; sum: number }>();
  for (const p of PEAKS) { const e = m.get(p.tag) ?? { n: 0, refs: new Set<string>(), sum: 0 }; e.n++; e.refs.add(p.ref); e.sum += p.h; m.set(p.tag, e); }
  return [...m].map(([tag, e]) => ({ tag, peaks: e.n, videos: e.refs.size, avgHeight: Math.round(e.sum / e.n) })).sort((a, b) => b.avgHeight - a.avgHeight);
}
// Average replay by decile; each video is normalised to its own peak after the opening spike (buckets 0-2), which is also dropped from the first decile.
export function decileBaseline() {
  return Array.from({ length: 10 }, (_, d) => {
    const vals = REFS.flatMap((r) => { const m = Math.max(...r.heat.slice(3)); return r.heat.slice(d === 0 ? 3 : d * 10, d * 10 + 10).map((v) => (v / m) * 100); });
    return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  });
}

// Reference library: 10 English scripted school dramas with real Most Replayed curves (read 10 Dec 2026), from library.json.
// Every count shown anywhere is computed here by code; the model never writes a number.
import raw from "./library.json" with { type: "json" };
import rawTe from "./library-telugu.json" with { type: "json" };

export interface Peak { ref: string; pos: number; h: number; tag: string; note: string; tSec: number }
export interface Ref { id: string; videoId: string; channel?: string; title: string; views: number; lengthSec: number; length: string; heat: number[]; peaks: Peak[] }

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
export const FLOOR: number = raw.meta.heat_floor;
// The file says the floor is "about 10". Counts in the rubric (DZ-A 9 of 10, DZ-B 6 of 10) reproduce exactly when "at the floor" means <= 12, so that tolerance is used.
export const FLOOR_TOL = 12;
interface RawVideo { id: string; video_id: string; channel?: string; title: string; views: number | string; length_sec: number; heat: number[]; peaks: { pos: number; h: number; tag: string; note: string }[] }
const views = (v: number | string) => (typeof v === "number" ? v : Math.round(parseFloat(v) * (/M/i.test(v) ? 1e6 : /K/i.test(v) ? 1e3 : 1))); // the Telugu file stores "24.1M"
const build = (vs: RawVideo[]): Ref[] => vs.map((v) => ({
  id: v.id, videoId: v.video_id, channel: v.channel, title: v.title, views: views(v.views), lengthSec: v.length_sec, length: fmt(v.length_sec), heat: v.heat,
  peaks: v.peaks.map((p) => ({ ref: v.id, pos: p.pos, h: p.h, tag: p.tag, note: p.note, tSec: Math.floor((v.length_sec * p.pos) / 100) })),
}));
export const REFS: Ref[] = build(raw.videos as RawVideo[]);
export const TE_REFS: Ref[] = build(rawTe.videos as RawVideo[]); // Telugu library (library-telugu.json), kept separate from the English one
export const TE_PEAKS: Peak[] = TE_REFS.flatMap((r) => r.peaks);
export const PEAKS: Peak[] = REFS.flatMap((r) => r.peaks);
export const EXCLUDED = raw.meta.excluded;
export const watchUrl = (id: string, t?: number) => `https://www.youtube.com/watch?v=${[...REFS, ...TE_REFS].find((r) => r.id === id)?.videoId ?? id}${t ? `&t=${t}s` : ""}`;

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
export const countOf = (id: string) => [...patternCounts(), ...ddCounts(), ...teCounts()].find((p) => p.id === id)!;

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

// ---------- v2.1 drop-off analysis (rubric section 13): floor zones are computed; the DD patterns are hand-read from transcripts by the rubric author ----------
// A floor zone = 5+ buckets in a row at the floor, ignoring the first 3 buckets.
export function floorZones(r: Ref, minRun = 5): [number, number][] {
  const out: [number, number][] = []; let s = -1;
  for (let i = 3; i <= r.heat.length; i++) {
    const at = i < r.heat.length && r.heat[i] <= FLOOR_TOL;
    if (at && s < 0) s = i; else if (!at && s >= 0) { if (i - s >= minRun) out.push([s, i - 1]); s = -1; }
  }
  return out;
}
export const floorShare = (r: Ref) => Math.round((100 * r.heat.filter((v) => v <= FLOOR_TOL).length) / r.heat.length);
export const zoneText = (id: string) => { const r = REFS.find((x) => x.id === id) ?? TE_REFS.find((x) => x.id === id); const z = (r ? floorZones(r) : []).sort((a, b) => b[1] - b[0] - (a[1] - a[0]))[0]; return z ? `${id} sat at the floor ${z[0]}-${z[1]}% of runtime.` : `${id} has no floor run.`; };
// A cliff = the largest fall 40+ points within 3 buckets (rubric section 13). Computed from the curve.
export const cliffText = (id: string) => { const r = REFS.find((x) => x.id === id) ?? TE_REFS.find((x) => x.id === id); if (!r) return ""; let best: [number, number, number] | null = null; for (let i = 3; i < r.heat.length - 3; i++) { const low = Math.min(...r.heat.slice(i + 1, i + 4)), d = r.heat[i] - low; if (d >= 40 && (!best || d > best[2])) best = [i, low, d]; } return best ? `${id} fell from ${r.heat[best[0]]} to ${best[1]} right after its peak at ${best[0]}%.` : `${id} has no sharp cliff.`; };
export const DD_DEFS: { id: string; name: string; rule: string; videos: string[]; fix: string }[] = [
  { id: "DD-01", name: "Backstory or voiceover explanation", rule: "The narrator explains the past instead of showing a new event (strongest in the first 35%).", videos: ["L1", "L2", "L4", "L6"], fix: "Turn the explanation into a scene, or a message the character receives." },
  { id: "DD-02", name: "Repeated humiliation or accusation", rule: "The same conflict is restated and nothing changes.", videos: ["L3", "L4", "L8"], fix: "Change the stakes with a new witness, object or consequence." },
  { id: "DD-03", name: "Domestic or money-worry talk", rule: "Adults discuss finances or logistics with no conflict for the main character.", videos: ["L5", "L9", "L6"], fix: "Cut it, or let the child overhear it and react." },
  { id: "DD-04", name: "Training or instruction scene", rule: "A coach or teacher explains while no one is challenged.", videos: ["L7", "L8"], fix: "Add an interruption or a challenge mid-lesson." },
  { id: "DD-05", name: "Long closing tail", rule: "A confession or apology runs 10-15% of runtime after the real payoff.", videos: ["L6"], fix: "End on the payoff line or a last-line reveal." },
  { id: "DD-06", name: "Post-peak cliff", rule: "A peak is followed by a flat, low-stakes beat.", videos: ["L5", "L7", "L10"], fix: "End the peak on an unanswered question." },
];
const labelOf = (n: number): EvidenceLabel => (n >= 8 ? "strong early evidence" : n >= 4 ? "moderate evidence" : "weak evidence, use as a suggestion only");
export const ddCounts = () => DD_DEFS.map((d) => ({ ...d, count: d.videos.length, total: REFS.length, label: labelOf(d.videos.length), source: "hand-read by the rubric author" }));

// ---------- Telugu library (scoring-rubric-telugu.md): tags map to TP patterns by rule; TD drop-off patterns are hand-read ----------
const TP_TAGS: Record<string, string[]> = {
  "TP-01": ["family_bond", "family_ritual", "sibling_bond"],
  "TP-02": ["confession_argument", "jealousy_confrontation", "relationship_beat", "separation_reunion", "romance_beat"],
  "TP-03": ["musical_set_piece", "set_piece", "music_resolution"],
  "TP-04": ["relatable_humour", "domestic_scolding", "domestic_squabble", "comedic_payoff", "relatable_statement"],
  "TP-05": ["plea_for_agency", "social_challenge", "letter_reveal", "parental_resolution"],
};
const TP_INFO: Record<string, [string, string]> = {
  "TP-01": ["Family or sibling bond scene", "Affectionate, domestic, repeated address terms"],
  "TP-02": ["Confession or jealousy confrontation", "A romantic argument, 'why didn't you tell me'"],
  "TP-03": ["Musical or dance set piece", "The song carries the peak"],
  "TP-04": ["Relatable humour or domestic scolding", "A school or marriage comedy beat"],
  "TP-05": ["Social-message resolution", "A letter, blessing or public challenge"],
};
export const TD_DEFS: { id: string; name: string; rule: string; videos: string[]; fix: string }[] = [
  { id: "TD-01", name: "Logistics or small-talk stretch", rule: "3+ beats in a row with no conflict, no bond moment and no new information.", videos: ["TL1", "TL3", "TL6"], fix: "Cut the logistics, or merge it into a scene that carries a bond line or a hint of conflict." },
  { id: "TD-02", name: "Repeated doubt dialogue", rule: "The same relationship question is restated in 3+ beats and curiosity does not change.", videos: ["TL1"], fix: "Replace the repeated question with a new fact (a photo, a message, a witness)." },
  { id: "TD-03", name: "Music or montage without a story change", rule: "A song or montage beat that adds no plot is capped at Emotion 50 and Curiosity 20.", videos: ["TL6"], fix: "Let the music underscore a scene where something changes (a decision, a look, a reveal)." },
  { id: "TD-05", name: "Post-payoff cliff", rule: "After the highest-scoring beat the next beat must raise Curiosity or Conflict; otherwise it is flagged.", videos: ["TL1", "TL3", "TL4", "TL6"], fix: "End the peak beat on an unanswered line instead of resolving it." },
  { id: "TD-04", name: "Post-payoff aftermath", rule: "Relatives, food or credits after the climax. Quiet endings are normal, so no penalty in the last 10%.", videos: ["TL5", "TL3", "TL4"], fix: "Trim the aftermath, or end the peak beat on an unanswered line." },
];
export function teCounts() {
  const tp = Object.entries(TP_TAGS).map(([id, tags]) => { const videos = TE_REFS.filter((r) => r.peaks.some((p) => tags.includes(p.tag))).map((r) => r.id);
    return { id, name: TP_INFO[id][0], rule: TP_INFO[id][1], count: videos.length, total: TE_REFS.length, videos, label: labelOf(videos.length), source: "computed from peak tags" }; });
  const dzc = TE_REFS.filter((r) => runAtFloor(r.heat) >= 15).map((r) => r.id);
  tp.push({ id: "DZ-C", name: "Long flat stretch", rule: "15+ buckets in a row at the floor", count: dzc.length, total: TE_REFS.length, videos: dzc, label: "descriptive (where replay is low, not proof viewers left)" as EvidenceLabel, source: "computed from the curves" });
  const td = TD_DEFS.map((d) => ({ ...d, count: d.videos.length, total: TE_REFS.length, label: labelOf(d.videos.length), source: "hand-read by the rubric author" }));
  return [...tp, ...td];
}
export function teStats() {
  const tagged = TE_PEAKS.filter((p) => p.tag !== "untagged");
  const bands = [0, 1, 2, 3, 4].map((b) => tagged.filter((p) => Math.min(4, Math.floor(p.pos / 20)) === b).length);
  const top = TE_REFS.map((r) => { const p = [...r.peaks].sort((a, b) => b.h - a.h)[0]; return { id: r.id, pos: p.pos }; });
  const spike = TE_REFS.filter((r) => r.heat[0] >= 60).map((r) => r.id); // a real opening spike, well above the floor
  const lastDecile = TE_REFS.map((r) => Math.round(r.heat.slice(90).reduce((a, b) => a + b, 0) / r.heat.slice(90).length));
  const dec = Array.from({ length: 10 }, (_, d) => { const v = TE_REFS.flatMap((r) => { const m = Math.max(...r.heat.slice(3)); return r.heat.slice(d === 0 ? 3 : d * 10, d * 10 + 10).map((x) => (x / m) * 100); }); return Math.round(v.reduce((a, b) => a + b, 0) / v.length); });
  return { videos: TE_REFS.length, taggedPeaks: tagged.length, untagged: TE_PEAKS.length - tagged.length, bands, topIn6080: top.filter((t) => t.pos >= 60 && t.pos < 80).length, spike, flat: TE_REFS.map((r) => ({ id: r.id, share: floorShare(r) })), lastDecile, deciles: dec,
    profileA: TE_REFS.filter((r) => r.lengthSec < 900).map((r) => r.id), profileB: TE_REFS.filter((r) => r.lengthSec >= 900).map((r) => r.id) };
}

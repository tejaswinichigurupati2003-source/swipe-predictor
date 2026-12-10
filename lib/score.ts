// Deterministic attention estimator. Same script in => same numbers out. No model calls here.
// Patterns A-D and the drop-off rules come from swipe-pattern-logic.md; weights, lexicons and
// durations other than 2.5 words/sec are OUR assumptions (the "main scoring design" file was not supplied).
import { PATTERNS, REFS, confidenceOf, watchUrl, type PatternId } from "./library.ts";
import { retrieve } from "./retrieve.ts";

export const RUBRIC_VERSION = "2.0";
export const DISCLAIMER =
  "Attention scores are AI-generated estimates based on script characteristics and reference evidence. They are not measured audience retention or guaranteed viewer behaviour.";
export const METHOD_NOTE =
  "The base estimator is a deterministic rule-based scorer (keyword and structure features, timing from word counts). AI is used only to draft rewrites, which are re-scored by this same scorer.";

export interface Dims { conflict: number; curiosity: number; emotion: number; pace: number; clarity: number }
export interface BeatSem { i: number; conflict: number; curiosity: number; emotion: number; clarity: number; progression: number; repetitiveness: number; escalation: number; motivation: number; why?: string }
export interface Semantic { beats: BeatSem[]; hook: number; cliffhanger: number; nextEpisode: number; predictability: number; model: string }
export interface Beat {
  i: number; semWhy?: string; kind: "dialogue" | "action"; speaker?: string; text: string;
  start: number; end: number; dims: Dims; attention: number; tags: string[]; notes: string[];
}
export interface RefHit { id: string; title: string; url: string; tag: string; note: string; status: string; positionNote: string }
export interface DropOff {
  start: number; end: number; excerpt: string; attention: number; weakDims: string[];
  pattern: PatternId | null; patternName: string; tags: string[]; reason: string; fix: string;
  refs: RefHit[]; confidence: "low" | "medium"; beatIdx: number[];
}
export interface Finding { pattern: PatternId; text: string }
export interface Analysis {
  totalSec: number; beats: Beat[]; heat: number[];
  rubricVersion: string; mode: "rules" | "hybrid"; language: Language;
  survival: number[]; swipeRisk: number[]; earlySwipeRisk: number; modeledCompletion: number;
  scores: { retention: number; hook: number; cliffhanger: number; unlock: number };
  dims: Record<"hook" | "conflict" | "curiosity" | "emotion" | "pace" | "clarity", number>;
  dropoffs: DropOff[]; findings: Finding[]; confidence: "low"; disclaimer: string; methodNote: string; timing: "estimated";
}

export const HAZARD = { min: 0.002, max: 0.04, gamma: 1.5 };
const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
const words = (t: string) => t.split(/\s+/).filter(Boolean).length;
const rx = (w: string[]) => new RegExp(`\\b(?:${w.join("|")})`, "gi");
const count = (r: RegExp, t: string) => (t.match(r) || []).length;
// Lexicon hits: distinct matches only, capped at 3, and a keyword-stuffed line (4+ matches, over 30% of its words) counts once.
const hit = (r: RegExp, t: string) => {
  const m = (t.match(r) || []).map((x) => x.toLowerCase());
  if (!m.length) return 0;
  const h = m.length >= 4 && m.length / Math.max(1, words(t)) > 0.3 ? 1 : new Set(m).size;
  return Math.min(h, 3);
};

export interface Language { code: "en" | "hi" | "hinglish" | "te" | "ta"; name: string; experimental: boolean; codeSwitching: boolean; note: string }
const HINGLISH = /\b(?:hai|nahi|nahin|kya|mujhe|tum|aap|kyun|kyu|bhai|yaar|mat|hoon|tha|thi|kuch|abhi|sach|jhooth|maa|papa|didi)\b/gi;
export function detectLanguage(src: string): Language {
  const c = (r: RegExp) => (src.match(r) || []).length;
  const dev = c(/[\u0900-\u097F]/g), te = c(/[\u0C00-\u0C7F]/g), ta = c(/[\u0B80-\u0BFF]/g), lat = c(/[A-Za-z]/g);
  const tot = dev + te + ta + lat || 1;
  const mk = (code: Language["code"], name: string, cs: boolean, experimental = true): Language => ({ code, name, experimental, codeSwitching: cs,
    note: experimental ? "Experimental: the offline keyword scorer is English-only, so scores for this language need the semantic (AI) pass and are untested against real audiences." : "Primary tested language." });
  if (dev / tot > 0.3) return mk("hi", "Hindi", lat / tot > 0.1);
  if (te / tot > 0.3) return mk("te", "Telugu", lat / tot > 0.1);
  if (ta / tot > 0.3) return mk("ta", "Tamil", lat / tot > 0.1);
  if (count(HINGLISH, src) >= 3) return mk("hinglish", "Hinglish", true);
  return mk("en", "English", false, false);
}

const CONFLICT = rx(["liar", "lied", "lie\\b", "stop", "how dare", "get out", "hate", "shut up", "loser", "fake", "cheat", "stole", "steal", "fired", "kicked out", "ugly", "humiliat", "mock", "laugh", "threat", "your fault", "blame", "betray", "caught", "expel", "fight", "slap", "shove", "push", "grab", "yell", "slam", "scream", "never", "wrong", "freak", "disgust", "pathetic", "worthless", "don't belong", "insult", "bully", "tease", "embarrass", "ashamed", "stay away"]);
const HUMIL = rx(["laugh", "mock", "humiliat", "embarrass", "ugly", "freak", "pathetic", "bully", "tease", "ashamed", "worthless", "loser"]);
const CURIOUS = rx(["secret", "hidden", "nobody knows", "don't tell", "who is", "what if", "wait", "mystery", "envelope", "unknown number", "buzz", "text message", "notification", "you don't know", "what did", "why would", "how did", "he knows", "she knows", "didn't tell", "recording", "locked", "drawer", "password"]);
const REVEAL = rx(["the truth", "secret", "actually", "i am the", "my real", "billionaire", "i own", "owner", "she's my", "he's my", "my daughter", "my father", "my mother", "all along", "it was me", "i did it", "diagnos", "pregnant", "ceo", "founder", "real name", "adopted"]);
const EMOTION = rx(["cry", "tears", "sob", "hurt", "heart", "love", "miss you", "afraid", "scared", "alone", "sorry", "please", "proud", "shak", "whisper", "trembl", "hug", "broken", "angry", "furious", "devastat", "lonely", "hope", "forgive", "dying"]);
const EXPO = rx(["used to", "years ago", "back then", "when i was", "because", "the reason", "my whole life", "long story", "let me explain", "you see", "as you know", "grew up", "growing up"]);
const FILLER = /\b(?:well|um|uh|anyway|you know|basically|honestly)\b/gi;
const RESOLVE = /\b(?:the end|everything(?:'s| is) fine|all good now|goodbye|good night|problem solved|happily|it's finally over|all is forgiven)\b/i;
const GREET = /^(?:hi|hello|hey|good (?:morning|evening)|how are you|welcome)\b/i;
const MEET = rx(["nice to meet", "new kid", "introduc", "first time", "steps in", "stands up for", "walks over", "meet"]);
const SEPARATE = rx(["move away", "moving away", "transfer", "break up", "never see", "forbid", "not allowed", "leaving", "taken away", "apart"]);
const REUNITE = rx(["reunit", "you're back", "came back", "found you", "at last"]);
const CONFRONT = /\bi (?:want|need|wish)\b|\byou (?:hurt|ruined|lied|made me)\b|\bhow could you\b|\bwhy did you\b|\bi'?m (?:tired of|done)\b|\blook at me\b/i;

// ---------- parsing ----------
interface Unit { kind: "dialogue" | "action"; speaker?: string; text: string; extra: number }
const HEAD = /^(?:int\.|ext\.|int\/ext|cut to|smash cut|fade|scene\b|title:)/i;
const PAUSE = /^[\[(]\s*(pause|beat|silence)\s*(\d+(?:\.\d+)?)?\s*s?\s*[\])]$/i;
const DLG = /^([\p{Lu}\p{Lo}][\p{L}\p{M}\p{N}.'-]*(?: [\p{Lu}\p{Lo}][\p{L}\p{M}\p{N}.'-]*)?)\s*(?:\([^)]*\))?\s*[:：]\s*(\S.*)$/u;
const CAPS = /^[A-Z][A-Z0-9'-]*(?: [A-Z0-9'-]+){0,2}(?: \([^)]*\))?$/;

export function parseScript(src: string): Unit[] {
  const lines = src.replace(/\r/g, "").split("\n").map((l) => l.trim());
  const units: Unit[] = [];
  let pad = 0;
  const push = (kind: Unit["kind"], raw: string, speaker?: string) => {
    let extra = pad; pad = 0;
    const inline = raw.match(/\(\s*(?:pause|beat)\s*\)/gi);
    if (inline) extra += inline.length;
    const text = raw.replace(/\([^)]*\)|\[[^\]]*\]/g, " ").replace(/\s+/g, " ").trim();
    if (text) units.push({ kind, speaker, text, extra });
    else pad += extra;
  };
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (!l) continue;
    if (HEAD.test(l)) { pad += 1; continue; }
    const p = l.match(PAUSE);
    if (p) { const s = p[2] ? +p[2] : p[1].toLowerCase() === "beat" ? 1 : 1.5; if (units.length) units[units.length - 1].extra += s; else pad += s; continue; }
    const d = l.match(DLG);
    if (d) { push("dialogue", d[2], d[1]); continue; }
    if (CAPS.test(l) && lines[i + 1] && !CAPS.test(lines[i + 1]) && !HEAD.test(lines[i + 1])) {
      let j = i + 1, txt = "";
      while (j < lines.length && lines[j] && !CAPS.test(lines[j]) && !HEAD.test(lines[j])) txt += " " + lines[j++];
      push("dialogue", txt, l.replace(/\s*\([^)]*\)/, ""));
      i = j - 1; continue;
    }
    push("action", l);
  }
  return units;
}

export const unitsToText = (beats: Pick<Beat, "kind" | "speaker" | "text">[]) =>
  beats.map((b) => (b.kind === "dialogue" ? `${b.speaker}: ${b.text}` : b.text)).join("\n");

// ---------- scoring ----------
interface Raw { conflict: number; humil: number; curious: number; reveal: number; emo: number; expo: number; q: number }
const rawOf = (t: string): Raw => ({
  conflict: hit(CONFLICT, t), humil: hit(HUMIL, t), curious: hit(CURIOUS, t), reveal: hit(REVEAL, t),
  emo: hit(EMOTION, t), expo: hit(EXPO, t), q: Math.min(2, (t.match(/\?/g) || []).length),
});
const tokens = (t: string) => new Set((t.toLowerCase().match(/[a-z']{4,}/g) || []));
const jaccard = (a: Set<string>, b: Set<string>) => {
  if (!a.size || !b.size) return 0;
  let n = 0; a.forEach((x) => b.has(x) && n++);
  return n / (a.size + b.size - n);
};
const W = { conflict: 0.28, curiosity: 0.24, emotion: 0.2, pace: 0.16, clarity: 0.12 };

export function analyze(src: string, sem?: Semantic): Analysis {
  const units = parseScript(src);
  if (!units.length) throw new Error("No script content found.");

  // timeline: dialogue 2.5 words/sec (supplied); action 1.5s + words/4 and pauses/headings are our assumptions
  let t = 0;
  const base = units.map((u, i) => {
    const w = words(u.text);
    const dur = (u.kind === "dialogue" ? Math.max(1, w / 2.5) : 1.5 + w / 4) + u.extra;
    const b = { i, u, w, start: t, end: t + dur, dur };
    t += dur; return b;
  });
  const total = t;
  const pos = (s: number) => s / total;
  const raws = base.map((b) => rawOf(b.u.text));

  // tags
  const tags: string[][] = base.map(() => []);
  const notes: string[][] = base.map(() => []);
  const findings: Finding[] = [];
  const adj = base.map(() => ({ conflict: 0, curiosity: 0, emotion: 0, pace: 0, clarity: 0 }));
  const firstC = raws.findIndex((r) => r.conflict > 0);
  const firstH = raws.findIndex((r) => r.humil > 0);
  if (firstH >= 0) tags[firstH].push("first_humiliation");

  // Pattern A
  if (firstC < 0) findings.push({ pattern: "A", text: "No conflict beat found. " + PATTERNS[0].rule });
  else if (pos(base[firstC].start) >= 0.15) findings.push({ pattern: "A", text: `First conflict starts at ${base[firstC].start.toFixed(0)}s (${Math.round(pos(base[firstC].start) * 100)}% of runtime); the rule asks for under 15%.` });
  else {
    let k = firstC + 1; while (k < raws.length && raws[k].conflict === 0 && raws[k].curious + raws[k].reveal + raws[k].q === 0) k++;
    const ok = k < raws.length && (raws[k].curious + raws[k].reveal + raws[k].q > 0);
    if (ok) { adj[firstC].conflict += 10; notes[firstC].push("Pattern A met: early conflict followed by new information (+10 Conflict)."); }
    else findings.push({ pattern: "A", text: "Early conflict is not followed by new information before the next conflict beat (or the script ends)." });
  }
  raws.forEach((r, i) => {
    if (i > 0 && r.conflict > 0 && raws[i - 1].conflict > 0 && r.curious + r.reveal + r.q === 0) {
      tags[i].push("repeated_conflict"); adj[i].pace -= 15; notes[i].push("Pattern A: repeated conflict with no new information (-15 Pace).");
    }
  });

  // Pattern B: exposition runs of 8%+ with no conflict/emotion
  let run: number[] = [];
  const flushRun = () => {
    if (run.length && run.reduce((s, i) => s + base[i].dur, 0) / total >= 0.08)
      run.forEach((i) => { tags[i].push("exposition_backstory"); adj[i].curiosity -= 12; notes[i].push("Pattern B: exposition with no conflict for 8%+ of runtime (-12 Curiosity)."); });
    run = [];
  };
  base.forEach((b, i) => {
    const r = raws[i];
    if ((r.expo > 0 || (b.u.kind === "dialogue" && b.w > 24)) && r.conflict === 0 && r.emo === 0) run.push(i); else flushRun();
  });
  flushRun();
  base.forEach((b, i) => {
    const r = raws[i];
    if (b.u.kind === "action" && b.dur >= 3 && r.conflict + r.curious + r.emo + r.reveal === 0) { tags[i].push("slow_buildup"); notes[i].push("Quiet setup with no conflict, question or emotion."); }
    if (r.reveal > 0 && b.u.kind === "dialogue") {
      tags[i].push("status_reveal");
      const p = pos((b.start + b.end) / 2), tied = [i, i - 1, i - 2].some((k) => k >= 0 && raws[k].conflict > 0);
      if (p >= 0.2 && p <= 0.6 && tied) { adj[i].curiosity += 10; adj[i].clarity += 5; notes[i].push("Pattern B met: reveal in the 20-60% window, tied to conflict (+10 Curiosity, +5 Clarity)."); }
      else if (p < 0.2 || p > 0.6) findings.push({ pattern: "B", text: `A reveal at ${b.start.toFixed(0)}s is outside the 20-60% window (at ${Math.round(p * 100)}%).` });
    }
  });

  // Pattern C
  const rel = base.map((b, i) => (count(MEET, b.u.text) ? "meet" : count(SEPARATE, b.u.text) ? "separate" : count(REUNITE, b.u.text) ? "reunite" : ""));
  rel.forEach((k, i) => { if (k) { tags[i].push("relationship_beat"); adj[i].emotion += 8; adj[i].curiosity += 8; notes[i].push(`Pattern C: relationship beat (${k}) (+8 Emotion, +8 Curiosity).`); } });
  const kinds = new Set(rel.filter(Boolean));
  if (kinds.has("meet") && kinds.size < 2) findings.push({ pattern: "C", text: PATTERNS[2].writerReason });

  // Pattern D
  let confrontFinal = false;
  base.forEach((b, i) => {
    if (b.u.kind === "dialogue" && CONFRONT.test(b.u.text)) {
      tags[i].push("emotional_confrontation");
      if (pos(b.start) >= 0.6) { confrontFinal = true; adj[i].emotion += 10; notes[i].push("Pattern D met: plain statement of want/hurt in the final 40% (+10 Emotion)."); }
    }
  });
  if (!confrontFinal) findings.push({ pattern: "D", text: PATTERNS[3].writerReason });

  // beat scores
  const beats: Beat[] = base.map((b, i) => {
    const r = raws[i], t0 = b.u.text, ex = Math.min(3, (t0.match(/!/g) || []).length);
    const sent = Math.max(1, (t0.match(/[.!?]+/g) || []).length);
    const overlap = i > 0 ? jaccard(tokens(t0), tokens(base[i - 1].u.text)) : 0;
    const d: Dims = {
      conflict: 30 + 22 * r.conflict + 6 * ex + (b.u.kind === "dialogue" && r.conflict && /\byou\b/i.test(t0) ? 8 : 0),
      curiosity: 32 + 18 * r.curious + 14 * r.reveal + 8 * r.q,
      emotion: 30 + 16 * r.emo + (ex ? 6 : 0),
      pace: 100 - (b.u.kind === "dialogue" ? Math.max(0, b.w - 18) * 3 : Math.max(0, b.dur - 3) * 10) - 5 * count(FILLER, t0) - 5 * r.expo - (overlap > 0.5 ? 30 * overlap : 0),
      clarity: 92 - Math.max(0, b.w / sent - 14) * 4 - (b.w < 3 ? 10 : 0),
    };
    const sb = sem?.beats.find((x) => x.i === i); // semantic features blend 50/50 with the rule features; pattern adjustments still apply after
    if (sb) {
      d.conflict = 0.5 * d.conflict + 0.5 * sb.conflict + 0.1 * (sb.escalation - 50);
      d.curiosity = 0.5 * d.curiosity + 0.5 * sb.curiosity;
      d.emotion = 0.5 * d.emotion + 0.5 * sb.emotion;
      d.clarity = 0.5 * d.clarity + 0.5 * sb.clarity;
      d.pace = d.pace - 0.3 * sb.repetitiveness + 0.1 * (sb.progression - 50);
    }
    (Object.keys(d) as (keyof Dims)[]).forEach((k) => (d[k] = clamp(d[k] + adj[i][k])));
    const attention = clamp(d.conflict * W.conflict + d.curiosity * W.curiosity + d.emotion * W.emotion + d.pace * W.pace + d.clarity * W.clarity);
    return { i, semWhy: sb?.why?.slice(0, 240), kind: b.u.kind, speaker: b.u.speaker, text: t0, start: b.start, end: b.end, dims: d, attention, tags: tags[i], notes: notes[i] };
  });

  // second-by-second map (beat score at each second, then 3-point smoothing)
  const n = Math.max(1, Math.ceil(total));
  const rawHeat = Array.from({ length: n }, (_, s) => (beats.find((b) => s + 0.5 < b.end) ?? beats[beats.length - 1]).attention);
  const heat = rawHeat.map((_, s) => clamp((rawHeat[Math.max(0, s - 1)] + rawHeat[s] + rawHeat[Math.min(n - 1, s + 1)]) / 3));
  const mean = (a: number, b: number) => { const sl = heat.slice(Math.max(0, Math.floor(a)), Math.max(Math.floor(a) + 1, Math.ceil(b))); return sl.reduce((x, y) => x + y, 0) / sl.length; };
  const wmean = (f: (b: Beat) => number) => beats.reduce((s, b) => s + f(b) * (b.end - b.start), 0) / total;

  // Hook (first 3s) and Cliffhanger (last 5s)
  const first = beats.filter((b) => b.start < 3);
  const hookFeature = Math.max(...first.map((b) => Math.max(b.dims.conflict, b.dims.curiosity))) - (GREET.test(beats[0].text) ? 15 : 0);
  const hookF = sem ? 0.5 * hookFeature + 0.5 * sem.hook : hookFeature;
  const hook = clamp(0.5 * mean(0, Math.min(3, total)) + 0.5 * hookF);
  const last = beats.filter((b) => b.end > total - 5);
  const lastText = beats[beats.length - 1].text, lastRaw = raws.slice(-last.length);
  const cliffFeature = 35 + (/[?]$|[—-]$|\.{3}$/.test(lastText.trim()) ? 25 : 0)
    + (lastRaw.some((r) => r.curious + r.reveal + r.q > 0) ? 20 : 0) + (lastRaw.some((r) => r.conflict > 0) ? 10 : 0)
    + (rel[rel.length - 1] === "separate" ? 10 : 0) - (RESOLVE.test(last.map((b) => b.text).join(" ")) ? 35 : 0);
  const cliffF = sem ? 0.5 * cliffFeature + 0.5 * (0.6 * sem.cliffhanger + 0.4 * sem.nextEpisode) : cliffFeature;
  const cliff = clamp(0.5 * mean(Math.max(0, total - 5), total) + 0.5 * cliffF);
  const retention = clamp(heat.reduce((s, v) => s + v, 0) / n);
  const unlock = clamp(sem ? 0.45 * cliff + 0.25 * retention + 0.15 * hook + 0.15 * sem.nextEpisode : 0.5 * cliff + 0.3 * retention + 0.2 * hook);
  // Modeled survival: per-second abandonment hazard rises as predicted attention falls; first 3 s scaled up when Hook is weak.
  // Parameters are fixed guesses (uncalibrated) and versioned with RUBRIC_VERSION.
  let S = 1;
  const hz = heat.map((v, s) => Math.min(0.5, (HAZARD.min + (HAZARD.max - HAZARD.min) * Math.pow(1 - v / 100, HAZARD.gamma)) * (s < 3 ? 1 + (1 - hook / 100) : 1)));
  const survival = hz.map((h) => { S *= 1 - h; return Math.round(S * 1000) / 10; });
  const early = Math.round((1 - survival[Math.min(2, n - 1)] / 100) * 1000) / 10;

  // drop-offs (rules from swipe-pattern-logic.md section 5)
  const DEAD = ["exposition_backstory", "repeated_conflict", "slow_buildup"];
  const PEAK = ["first_humiliation", "relationship_beat", "status_reveal", "emotional_confrontation", "payoff"];
  const why: string[][] = beats.map(() => []);
  beats.forEach((b, i) => {
    const prev = beats.slice(Math.max(0, i - 2), i).map((x) => x.attention);
    if (b.attention < 50) why[i].push(`score ${b.attention} is below 50`);
    else if (prev.length && b.attention <= prev.reduce((a, c) => a + c, 0) / prev.length - 15) why[i].push("score is 15+ points below the previous two beats");
    const dz = b.tags.filter((x) => DEAD.includes(x)); if (dz.length) why[i].push(`dead-zone tag ${dz.join(", ")}`);
  });
  const isPeak = (b: Beat) => b.tags.some((x) => PEAK.includes(x)) || Math.max(b.dims.conflict, b.dims.curiosity, b.dims.emotion) >= 60; // proxy: keyword tagger is thin
  for (let i = 0; i < beats.length;) {
    if (isPeak(beats[i])) { i++; continue; }
    let j = i; while (j < beats.length && !isPeak(beats[j])) j++;
    const len = beats[j - 1].end - beats[i].start;
    if (len / total >= 0.08) for (let k = i; k < j; k++) why[k].push(`${Math.round((len / total) * 100)}% of runtime (${len.toFixed(0)}s) with no peak-type beat`);
    i = j;
  }
  const groups: number[][] = [];
  beats.forEach((_, i) => { if (why[i].length) { const g = groups[groups.length - 1]; g && g[g.length - 1] === i - 1 ? g.push(i) : groups.push([i]); } });

  const dimName = { conflict: "Conflict", curiosity: "Curiosity", emotion: "Emotion", pace: "Pace", clarity: "Clarity" } as const;
  const patOfDim = { conflict: "A", curiosity: "B", emotion: "D", pace: "A", clarity: "B" } as const;
  const dropoffs: DropOff[] = groups.map((g) => {
    const bs = g.map((i) => beats[i]), dur = bs.reduce((s, b) => s + b.end - b.start, 0);
    const dm = (k: keyof Dims) => bs.reduce((s, b) => s + b.dims[k] * (b.end - b.start), 0) / dur;
    const keys = (Object.keys(dimName) as (keyof Dims)[]).sort((a, b) => dm(a) - dm(b));
    const weak = keys.filter((k) => dm(k) < 50).slice(0, 2);
    const tg = [...new Set(bs.flatMap((b) => b.tags.filter((x) => DEAD.includes(x))))];
    const pattern: PatternId = tg.includes("repeated_conflict") ? "A" : tg.length ? "B" : patOfDim[weak[0] ?? keys[0]];
    const HINT = { conflict: "conflict humiliation", curiosity: "reveal secret", emotion: "confrontation", pace: "repeated slow", clarity: "exposition backstory" };
    const ev = retrieve(`${tg.join(" ")} ${weak.map((k) => HINT[k]).join(" ")} ${bs.map((b) => b.text).join(" ")}`, pattern);
    const pat = PATTERNS.find((p) => p.id === pattern)!;
    const att = clamp(bs.reduce((s, b) => s + b.attention * (b.end - b.start), 0) / dur);
    const reasons = [...new Set(g.flatMap((i) => why[i]))];
    return {
      start: bs[0].start, end: bs[bs.length - 1].end, excerpt: bs.map((b) => (b.speaker ? `${b.speaker}: ` : "") + b.text).join(" / ").slice(0, 220),
      attention: att, weakDims: weak.map((k) => dimName[k]), pattern, patternName: pat.name, tags: tg,
      reason: `Predicted ${att}/100. ${weak.length ? "Weak: " + weak.map((k) => `${dimName[k]} ${Math.round(dm(k))}`).join(", ") + ". " : ""}Flagged because ${reasons.join("; ")}.${bs.find((b) => b.semWhy)?.semWhy ? " Model note: " + bs.find((b) => b.semWhy)!.semWhy : ""}`,
      fix: pat.writerReason,
      refs: ev.map((e) => ({ id: e.ref, title: REFS.find((r) => r.id === e.ref)!.title, url: watchUrl(e.ref), tag: e.tag, note: e.note, status: e.status, positionNote: "position % not yet recorded in the library" })),
      confidence: confidenceOf(ev), beatIdx: g,
    };
  }).sort((a, b) => a.attention - b.attention).slice(0, 5);

  if (!sem && detectLanguage(src).experimental) findings.push({ pattern: "A", text: detectLanguage(src).note });
  return {
    totalSec: total, beats, heat, rubricVersion: RUBRIC_VERSION, mode: sem ? "hybrid" : "rules", language: detectLanguage(src),
    survival, swipeRisk: hz.map((h) => Math.round(h * 1000) / 10), earlySwipeRisk: early, modeledCompletion: survival[n - 1],
    scores: { retention, hook, cliffhanger: cliff, unlock },
    dims: { hook, conflict: clamp(wmean((b) => b.dims.conflict)), curiosity: clamp(wmean((b) => b.dims.curiosity)), emotion: clamp(wmean((b) => b.dims.emotion)), pace: clamp(wmean((b) => b.dims.pace)), clarity: clamp(wmean((b) => b.dims.clarity)) },
    dropoffs, findings, confidence: "low", disclaimer: DISCLAIMER, methodNote: METHOD_NOTE, timing: "estimated",
  };
}

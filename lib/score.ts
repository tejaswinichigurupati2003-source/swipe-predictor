// Deterministic attention estimator following scoring-rubric.md v2 (sections 4-10). Same script in => same numbers out. No model calls here.
// Choices the rubric does not fix are marked "extension" and listed in the README.
import { countOf, patternCounts, REFS, TE_REFS, watchUrl, zoneText, cliffText, DD_DEFS, TD_DEFS } from "./library.ts";
import { retrieve } from "./retrieve.ts";

export const RUBRIC_VERSION = "3.1";
export const DISCLAIMER =
  "Attention scores are AI estimates, not real audience data for this script. Attention scores are AI-generated estimates based on script characteristics and reference evidence. They are not measured audience retention or guaranteed viewer behaviour.";
export const METHOD_NOTE =
  "The base estimator is a deterministic rule-based scorer (the rubric's fallback features and formulas, timing from word counts). An optional AI pass adds semantic features that blend 50/50 into the same formulas; AI also drafts rewrites, which are re-scored by this same scorer.";

export interface Dims { hook: number; conflict: number; curiosity: number; emotion: number; pace: number; clarity: number }
export interface BeatSem { i: number; conflict: number; curiosity: number; emotion: number; clarity: number; progression: number; repetitiveness: number; escalation: number; motivation: number; why?: string }
export interface Semantic { beats: BeatSem[]; hook: number; cliffhanger: number; nextEpisode: number; predictability: number; model: string }
export interface Beat {
  i: number; scene: number; semWhy?: string; kind: "dialogue" | "action"; speaker?: string; text: string;
  start: number; end: number; dims: Dims; attention: number; features: string[]; tags: string[]; reason: string; notes: string[];
}
export interface RefHit { id: string; title: string; url: string; tag: string; note: string; status: string; positionNote: string }
export interface DropOff {
  start: number; end: number; excerpt: string; attention: number; weakDims: string[];
  pattern: string | null; patternName: string; cause: string; tags: string[]; reason: string; fix: string;
  refs: RefHit[]; confidence: "low" | "medium"; evidenceLabel: string; beatIdx: number[];
}
export interface Finding { pattern: string; text: string }
export interface Language { code: "en" | "hi" | "hinglish" | "te" | "ta"; name: string; experimental: boolean; codeSwitching: boolean; note: string }
export interface Analysis {
  totalSec: number; beats: Beat[]; heat: number[];
  rubricVersion: string; mode: "rules" | "hybrid"; language: Language; teProfile?: "A" | "B";
  survival: number[]; swipeRisk: number[]; earlySwipeRisk: number; modeledCompletion: number;
  scores: { retention: number; hook: number; cliffhanger: number; unlock: number };
  band: "strong" | "workable" | "at risk";
  dims: Dims;
  patterns: { id: string; name: string; count: number; total: number; label: string }[];
  dropoffs: DropOff[]; dropoffCount: number; findings: Finding[]; safety: boolean;
  confidence: "low"; disclaimer: string; methodNote: string; timing: "estimated";
}

export const HAZARD = { min: 0.002, max: 0.04, gamma: 1.5 };
const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
const words = (t: string) => t.split(/\s+/).filter(Boolean).length;
const rx = (w: string[]) => new RegExp(`\\b(?:${w.join("|")})`, "i");
const trim25 = (s: string, k = 25) => { const w = s.split(/\s+/); return w.length <= k ? s : w.slice(0, k).join(" ").replace(/[,;:]$/, "") + "."; };
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

const TENGLISH = /\b(?:enduku|nenu|nuvvu|nuvve|naaku|neeku|cheppu|cheppaledu|ledhu|ayyo|unnav|chesav|vachav|telusa|kaadu|amma|nanna|chelli|akka|annayya)\b/gi;
const TE_NOTE = "Telugu: scored with the Telugu addendum and the 10-video Telugu library. Experimental: n=10 long-form references, and the offline keyword scorer has only a small Telugu starter lexicon, so the semantic (AI) pass is strongly recommended.";
const HINGLISH = /\b(?:hai|nahi|nahin|kya|mujhe|tum|aap|kyun|kyu|bhai|yaar|mat|hoon|tha|thi|kuch|abhi|sach|jhooth|maa|papa|didi)\b/gi;
export function detectLanguage(src: string): Language {
  const c = (r: RegExp) => (src.match(r) || []).length;
  const dev = c(/[ऀ-ॿ]/g), te = c(/[ఀ-౿]/g), ta = c(/[஀-௿]/g), lat = c(/[A-Za-z]/g);
  const tot = dev + te + ta + lat || 1;
  const mk = (code: Language["code"], name: string, cs: boolean, experimental = true): Language => ({ code, name, experimental, codeSwitching: cs,
    note: code === "te" ? TE_NOTE : experimental ? "Experimental: the reference library is English and the offline keyword scorer is English-only, so scores for this language need the semantic (AI) pass and are untested against real audiences." : "Primary tested language." });
  if (dev / tot > 0.3) return mk("hi", "Hindi", lat / tot > 0.1);
  if (te / tot > 0.3) return mk("te", "Telugu", lat / tot > 0.1);
  { const tn = (src.match(TENGLISH) || []).length; if (tn >= 3 && tn > (src.match(HINGLISH) || []).length) return mk("te", "Telugu (Roman script)", true); }
  if (ta / tot > 0.3) return mk("ta", "Tamil", lat / tot > 0.1);
  if ((src.match(HINGLISH) || []).length >= 3) return mk("hinglish", "Hinglish", true);
  return mk("en", "English", false, false);
}

// ---------- beat features (rubric section 10) ----------
const CONFLICT = rx(["liar", "lied", "lie\\b", "cheat", "stole", "steal", "fake", "loser", "ugly", "pathetic", "worthless", "freak", "humiliat", "mock", "embarrass", "bully", "tease", "blame", "your fault", "betray", "expel", "fight", "slap", "shove", "push", "grab", "slam", "scream", "yell", "threat", "how dare", "get out", "shut up", "hate", "stay away", "stop it", "swap", "knock", "pour", "pulls? (?:a |the )?chair", "falls?\\b", "laugh", "oops", "you're easy", "don't belong", "except people who", "forfeit", "punch", "kick"]);
const PHYSICAL = rx(["slam", "shove", "push", "slap", "punch", "kick", "fight", "knock", "grab", "falls?\\b"]);
const HUMIL = rx(["laugh", "mock", "humiliat", "embarrass", "ugly", "freak", "pathetic", "bully", "tease", "worthless", "loser", "oops", "you're easy"]);
const FRICTION = /\b(?:no|nope|don't|can't|won't|didn't|never|but|why|enough|refuse|wrong|careful|someone|already inside|turns around|footsteps|shadow|watching|followed)\b/i;
const STRICTQ = rx(["secret", "hidden", "nobody knows", "nobody saw", "don't tell", "who is", "what if", "mystery", "unknown", "voicemail", "you don't know", "what did", "why would", "how did", "he knows", "she knows", "didn't tell", "i know what you did", "recording", "locked", "handwriting", "who put", "already inside"]); // a real open question (not a bare "?")
const DOMESTIC = rx(["rent\\b", "bills?\\b", "mortgage", "salary", "laid off", "can't afford", "cannot afford", "money", "paycheck", "groceries", "settlement", "loan", "debt"]);
const TRAIN = rx(["get up", "lesson", "practi[cs]e", "coach", "sensei", "training", "learn to", "stance", "repeat after me", "assignment"]);
const CUTOFF = /[—–]\s*$|\.{3}\s*$|…\s*$/; // a line broken off mid-moment is an unanswered beat
const OPENASK = /\btell me\b|\bexplain\b|\bwhat (?:happened|now|next)\b/i;
const QUESTION = rx(["secret", "hidden", "nobody knows", "nobody saw", "don't tell", "who is", "what if", "wait", "mystery", "envelope", "unknown", "voicemail", "you don't know", "what did", "why would", "how did", "he knows", "she knows", "didn't tell", "i know what you did", "recording", "locked", "drawer", "handwriting", "someone", "folded paper", "note\\b", "missing", "who put", "already inside"]);
const REVEAL = rx(["the truth", "secret", "i am the", "my real", "billionaire", "i own", "owner", "she's my", "he's my", "my daughter", "my father", "my mother", "all along", "it was me", "i did it", "diagnos", "pregnant", "real name", "adopted", "i'm your (?:brother|sister)", "i wrote", "handwriting", "these aren't mine", "i never told", "never said anything", "twin"]);
const EXPO = rx(["used to", "years ago", "back then", "when i was", "because", "the reason", "my whole life", "long story", "let me explain", "as you know", "grew up", "growing up", "my name is", "i live in", "i like\\b", "every day", "works at", "moved here", "sometimes it rains", "ordinary day", "it takes", "we moved"]);
const CONFRONT = /\bi (?:want|need|wish)\b|\byou (?:hurt|ruined|lied|made me|said|called|cheated)\b|\bhow could you\b|\bwhy did you\b|\bi'?m (?:tired of|done)\b|\blook at me\b|\bi just wanted\b/i;
const PAYOFF = rx(["sends? it to the teacher", "face drops", "places the folder", "should be hers", "exposed", "busted", "wins?\\b", "won\\b", "punish", "suspend", "caught cheating", "consequence", "her phone buzzes. her face"]);
const MORAL = rx(["sorry", "apolog", "forgive", "lesson", "should have", "i was wrong", "friends again", "made peace", "reconcil"]);
const REACTION = rx(["says nothing", "goes quiet", "hands shake", "face (?:drops|changes)", "stares", "silence", "looks (?:down|away|at)", "freezes", "gasps", "shak", "swallows", "steps back", "sits down", "turns\\b", "whisper"]);
const REL = rx(["nice to meet", "new kid", "introduc", "first time", "steps in", "stands up for", "kiss", "crush", "reunit", "you're back", "came back", "i'm your (?:brother|sister)", "move away", "moving away", "never see", "forbid", "not allowed", "taken away"]);
const SEPARATE = rx(["move away", "moving away", "never see", "forbid", "not allowed", "taken away", "break up", "leaving"]);
const CRISIS = rx(["faint", "hospital", "collapse", "give up", "quit", "forfeit"]);
const RESOLVE = /\b(?:the end|everything(?:'s| is) fine|all good now|goodbye|good night|see you tomorrow|problem solved|happily|it's finally over|all is forgiven|they wave)\b/i;
const SAFETY = /\b(?:kill (?:your|my)self|hurt (?:your|my)self|harm (?:your|my)self|end (?:your|my) life|suicid\w*|you should (?:die|disappear)|nobody would miss you|go die|self[- ]harm|cut (?:your|my)self)\b/i;
export const safetyFlag = (t: string) => SAFETY.test(t);

const SONG = /(?:^|[^A-Za-z])(?:song|dance|music|montage|paata)(?![A-Za-z])|పాట|నృత్య|సంగీత/i;
// Starter Telugu lexicon (script + Roman). Small on purpose: the semantic pass is the real Telugu detector.
const TEL = { conflict: /అబద్ధ|మోసం|గొడవ|కోపం|వెళ్ళిపో|వెళ్లిపో|(?<![a-z])(?:abaddham|mosam|godava|kopam|vellipo)(?![a-z])/i, question: /ఎందుకు|రహస్యం|(?<![a-z])(?:enduku|rahasyam)(?![a-z])/i, reveal: /నిజం|రహస్యం|(?<![a-z])(?:nijam|rahasyam)(?![a-z])/i, bond: /అమ్మ|నాన్న|చెల్లి|అక్క|అన్నయ్య|ప్రేమ|(?<![a-z])(?:amma|nanna|chelli|akka|annayya|prema)(?![a-z])/i, moral: /క్షమించ|ఆశీర్వ|(?<![a-z])(?:kshaminchu|kshamincha|ashirvadam)(?![a-z])/i, confront: /ఎందుకు చెప్పలేదు|నాకు చెప్పలేదు|(?<![a-z])(?:enduku cheppaledu|naaku cheppaledu)(?![a-z])/i };
interface F { bond: boolean; song: boolean; conflict: boolean; friction: boolean; question: boolean; reveal: boolean; exposition: boolean; confront: boolean; rel: boolean; separate: boolean; payoff: boolean; moral: boolean; reaction: boolean; physical: boolean; humil: boolean; crisis: boolean }
const featuresOf = (t: string, kind: "dialogue" | "action", te = false): F => {
  const conflict = CONFLICT.test(t) || (te && TEL.conflict.test(t)), confront = kind === "dialogue" && (CONFRONT.test(t) || (te && TEL.confront.test(t))), reveal = REVEAL.test(t) || (te && TEL.reveal.test(t));
  return {
    conflict, friction: FRICTION.test(t), question: /\?/.test(t) || QUESTION.test(t) || CUTOFF.test(t.trim()) || (te && TEL.question.test(t)), reveal, confront, bond: te && kind === "dialogue" && TEL.bond.test(t), song: te && SONG.test(t),
    exposition: (EXPO.test(t) || (kind === "dialogue" && words(t) > 30)) && !conflict && !confront,
    rel: REL.test(t), separate: SEPARATE.test(t), payoff: PAYOFF.test(t), moral: MORAL.test(t) || (te && TEL.moral.test(t)), reaction: REACTION.test(t),
    physical: PHYSICAL.test(t), humil: HUMIL.test(t), crisis: CRISIS.test(t),
  };
};
const FNAMES: [keyof F, string][] = [["conflict", "conflict_marker"], ["question", "question_open"], ["reveal", "reveal"], ["exposition", "exposition"], ["confront", "confrontation"], ["rel", "relationship_event"], ["payoff", "payoff"], ["moral", "moral_resolution"], ["reaction", "reaction"], ["bond", "bond_moment"]];

// ---------- parsing ----------
interface Unit { kind: "dialogue" | "action"; speaker?: string; text: string; extra: number; scene: number }
const HEAD = /^(?:int\.|ext\.|int\/ext|cut to|smash cut|fade|scene\b|title:)/i;
const PAUSE = /^[\[(]\s*(pause|beat|silence)\s*(\d+(?:\.\d+)?)?\s*s?\s*[\])]$/i;
const DLG = /^([\p{Lu}\p{Lo}][\p{L}\p{M}\p{N}.'-]*(?: [\p{Lu}\p{Lo}][\p{L}\p{M}\p{N}.'-]*)?)\s*(?:\([^)]*\))?\s*[:：]\s*(\S.*)$/u;
const CAPS = /^(?:(?:MR|MRS|MS|DR)\. )?[A-Z][A-Z0-9'-]*(?: [A-Z0-9'-]+){0,2}(?: \([^)]*\))?$/;

export function parseScript(src: string): Unit[] {
  const lines = src.replace(/\r/g, "").split("\n").map((l) => l.trim());
  const units: Unit[] = [];
  let pad = 0, scene = 0;
  const push = (kind: Unit["kind"], raw: string, speaker?: string) => {
    let extra = pad; pad = 0;
    const inline = raw.match(/\(\s*(?:pause|beat)\s*\)/gi);
    if (inline) extra += inline.length;
    const text = raw.replace(/\([^)]*\)|\[[^\]]*\]/g, " ").replace(/\s+/g, " ").trim();
    if (!text) { pad += extra; return; }
    if (kind === "action" && words(text) > 30) { // prose paragraphs: two sentences per beat
      const s = text.split(/(?<=[.!?])\s+/);
      for (let k = 0; k < s.length; k += 2) units.push({ kind, text: s.slice(k, k + 2).join(" "), extra: k ? 0 : extra, scene });
    } else units.push({ kind, speaker, text, extra, scene });
  };
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (!l) continue;
    if (HEAD.test(l)) { pad += 1; scene++; continue; }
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
const WT = {
  early: { hook: 0.30, conflict: 0.20, curiosity: 0.20, emotion: 0.15, pace: 0.10, clarity: 0.05 },
  mid: { hook: 0.05, conflict: 0.25, curiosity: 0.25, emotion: 0.20, pace: 0.15, clarity: 0.10 },
  late: { hook: 0.00, conflict: 0.20, curiosity: 0.30, emotion: 0.25, pace: 0.10, clarity: 0.15 },
} as const;
const mult = (p: number) => (p < 0.1 ? 1.1 : p < 0.4 ? 0.95 : p < 0.8 ? 1 : 1.1);
const STOP = new Set(["INT", "EXT", "DAY", "NIGHT", "MORNING", "EVENING", "NOON", "LATER", "CONT", "THE", "END", "AFTERNOON", "NEXT", "SCHOOL", "HALLWAY", "KITCHEN", "STREET", "CLASSROOM", "LIBRARY", "GYM", "OFFICE", "BUS", "LAB", "HOME", "COURTYARD", "CORRIDOR", "CAFETERIA", "STAIRWELL", "YARD", "EMPTY", "PRINCIPAL"]);

export function analyze(src: string, sem?: Semantic, opts?: { teProfile?: "A" | "B" }): Analysis {
  const units = parseScript(src);
  if (!units.length) throw new Error("No script content found.");
  const lang = detectLanguage(src), te = lang.code === "te";
  // Telugu pace (addendum 4.5): ~2.0 words/s in Telugu script, ~2.3 in Roman script; English stays at the rubric 2.5
  const wps = te ? ((src.match(/[ఀ-౿]/g) || []).length > (src.match(/[A-Za-z]/g) || []).length ? 2.0 : 2.3) : 2.5;

  // timeline: dialogue 2.5 words/sec (rubric); action 1.5 s + words/4 and pauses/headings are our assumptions
  let t = 0;
  const base = units.map((u, i) => {
    const w = words(u.text), song = te && u.kind === "action" && SONG.test(u.text), dur = (song ? 30 : u.kind === "dialogue" ? Math.max(1, w / wps) : 1.5 + w / 4) + u.extra; // a Telugu song or dance direction is a 20-40 s beat (addendum 4.5)
    const b = { i, u, w, start: t, end: t + dur, dur, mid: 0 };
    t += dur; return b;
  });
  const total = t;
  base.forEach((b) => (b.mid = (b.start + b.end) / 2 / total));
  const F = base.map((b) => featuresOf(b.u.text, b.u.kind, te));
  // Telugu profile (addendum section 7): short comedy under ~15 min = A, long-form drama or romance = B. All 1-2 min scripts auto-select A; B is reachable only through opts.
  const prof: "A" | "B" = opts?.teProfile ?? (total < 900 ? "A" : "B");
  const M = !te ? mult : prof === "B" ? (p: number) => (p < 0.1 ? 1.05 : p < 0.4 ? 0.95 : p < 0.55 ? 1 : p < 0.85 ? 1.1 : 0.95) : (p: number) => (p < 0.1 ? 1.1 : 1);
  const wEarly = te && prof === "A" ? { ...WT.early, hook: 0.35, curiosity: 0.15 } : WT.early;
  const softOpenOk = te && prof === "B" && F.some((f, i) => base[i].start < 30 && (f.bond || f.rel));
  const names = new Set<string>([...base.map((b) => b.u.speaker?.toUpperCase()).filter(Boolean) as string[], ...(src.match(/\b[A-Z]{3,}\b/g) || []).filter((x) => !STOP.has(x))]);
  const notes: string[][] = base.map(() => []);
  const findings: Finding[] = [];

  // repeat: this beat and the previous beat are both conflict and add no new fact (rubric 5.2)
  const newFact = (f: F) => f.reveal || f.question || f.confront || f.payoff || f.moral;
  const strict = base.map((b, i) => F[i].reveal || F[i].confront || F[i].payoff || F[i].moral || STRICTQ.test(b.u.text)); // new information (a bare "?" does not count)
  const sceneOf = base.map((b) => b.u.scene), multi = new Set(sceneOf).size > 1;
  const sceneConflict = new Map<number, boolean>(), sceneNew = new Map<number, boolean>();
  base.forEach((_, i) => { if (F[i].conflict) sceneConflict.set(sceneOf[i], true); if (strict[i]) sceneNew.set(sceneOf[i], true); });
  // repeat (rubric 5.2): the same conflict comes back with no new fact. With scene headings, a conflict scene that follows a conflict scene and adds nothing; without them, adjacent beats.
  const sceneRepeat = (sc: number) => sc > 0 && !!sceneConflict.get(sc) && !!sceneConflict.get(sc - 1) && !sceneNew.get(sc - 1) && !sceneNew.get(sc);
  const repeatC = F.map((f, i) => (multi ? sceneRepeat(sceneOf[i]) : i > 0 && f.conflict && F[i - 1].conflict && !strict[i]) && !strict[i]);
  // echo (rubric 5.5 padding or repeated lines): a line that nearly repeats an earlier one
  const wset = (t: string) => new Set(t.toLowerCase().match(/[\p{L}']+/gu) || []);
  const echo = base.map((b, i) => { const a = wset(b.u.text); if (!a.size || strict[i]) return false;
    return base.slice(Math.max(0, i - 10), i).some((p) => { const c = wset(p.u.text); let n = 0; a.forEach((x) => c.has(x) && n++); return n / (a.size + c.size - n) >= 0.6; }); });
  const repeat = F.map((_, i) => repeatC[i] || echo[i]);
  // reveal with no earlier hint (rubric section 8): no earlier open question or conflict
  const noSetup = F.map((f, i) => f.reveal && i > 0 && !F.slice(0, i).some((g) => g.question || g.conflict || g.reveal)); // only the first reveal can lack a setup

  // opener for Hook: first sentence of beat 0; extension: if beat 0 is pure action, the first spoken line counts too
  const songNoPlot = F.map((f, i) => f.song && !(i > 0 && strict[i - 1]) && !(i + 1 < F.length && strict[i + 1]));
  const first = (t0: string) => t0.split(/(?<=[.!?])\s+/)[0];
  const openerExpo = F[0].exposition || (!!F[1] && F[1].exposition && base[1].start < 6); // extension: exposition in the opening beats scores in the rubric's 0-39 anchor

  const beats: Beat[] = base.map((b, i) => {
    const f = F[i], t0 = b.u.text;
    const nChars = [...names].filter((n) => new RegExp(`\\b${n}\\b`, "i").test(t0) || b.u.speaker?.toUpperCase() === n).length;
    // rubric 5.1: beats starting before 3 s are scored on their whole text; later beats on their opening sentence
    const hookRule = b.start < 3 ? (f.conflict || f.question ? 85 : openerExpo ? 30 : 50) : (featuresOf(first(t0), b.u.kind, te).conflict ? 85 : 50);
    const d: Dims = {
      hook: hookRule,
      conflict: (f.conflict ? 85 : f.friction ? 60 : 35) - (repeatC[i] ? 30 : 0),
      curiosity: f.question ? 85 : f.reveal ? 60 : 45, // extension: a plain reveal scores 60 (the fallback lists only reveal-with-question at 80)
      emotion: f.confront ? 85 : f.moral ? (F.slice(0, i).some((g) => g.conflict) ? 75 : 50) : f.reaction ? 65 : 45,
      pace: 85 - 3 * Math.max(0, b.w - 45) - (f.exposition ? 25 : 0) - (echo[i] ? 30 : 0),
      clarity: 80 - 10 * Math.max(0, nChars - 3) - (noSetup[i] ? 15 : 0), // extension: -15 for a reveal with no earlier hint (rubric 5.6 / test S6)
    };
    if (f.reveal && f.question) d.curiosity = 80;
    if (te) {
      if (f.bond) d.emotion += Math.min(10, 5 * (1 + (i > 0 && F[i - 1].bond ? 1 : 0))); // warmth sub-signal (addendum 4.4)
      if (f.song) d.emotion = 70; // a song or dance beat defaults to Emotion 70
      if (songNoPlot[i]) { d.emotion = Math.min(d.emotion, 50); d.curiosity = Math.min(d.curiosity, 20); notes[i].push("TD-03: song or montage with no story change."); }
      if (softOpenOk && b.start < 3) d.hook = Math.max(d.hook, 40); // a soft open is fine if the first 30 s set up a bond or setting (addendum 4.2)
    }
    const late = b.mid >= 0.8 && b.start >= 3;
    if (late && (f.payoff || f.reveal || f.moral)) { if (d.curiosity >= d.emotion) d.curiosity += 10; else d.emotion += 10; }
    const sb = sem?.beats.find((x) => x.i === i); // semantic features blend 50/50 with the rule features
    if (sb) {
      d.conflict = 0.5 * d.conflict + 0.5 * sb.conflict + 0.1 * (sb.escalation - 50);
      d.curiosity = 0.5 * d.curiosity + 0.5 * sb.curiosity;
      d.emotion = 0.5 * d.emotion + 0.5 * sb.emotion;
      d.clarity = 0.5 * d.clarity + 0.5 * sb.clarity;
      d.pace = d.pace - 0.3 * sb.repetitiveness + 0.1 * (sb.progression - 50);
    }
    if (sem && b.start < 3) d.hook = 0.5 * d.hook + 0.5 * sem.hook;
    (Object.keys(d) as (keyof Dims)[]).forEach((k) => (d[k] = clamp(d[k])));
    const w = b.start < 3 ? wEarly : late ? WT.late : WT.mid;
    const sum = d.hook * w.hook + d.conflict * w.conflict + d.curiosity * w.curiosity + d.emotion * w.emotion + d.pace * w.pace + d.clarity * w.clarity;
    // peak-type bonus, capped at +10 (rubric 6)
    const conflictBefore = F.slice(Math.max(0, i - 2), i + 1).some((g) => g.conflict);
    const bonus = Math.min(10, Math.max(
      f.physical && f.conflict ? 10 : 0, f.payoff ? 10 : 0, f.reveal && conflictBefore ? 8 : 0,
      f.moral && F.slice(0, i).some((g) => g.conflict) ? 6 : 0, f.humil || f.rel ? 4 : 0));
    if (bonus) notes[i].push(`Peak-type bonus +${bonus}.`);
    const attention = clamp(sum + bonus);
    const feats = FNAMES.filter(([k]) => f[k]).map(([, n]) => n);
    const tags: string[] = [];
    if (f.reveal) tags.push("status_reveal");
    if (f.exposition) tags.push("exposition_backstory");
    if (repeat[i]) tags.push("repeated_conflict");
    const why = feats.length ? feats.join(", ").replace(/_/g, " ") : "no conflict, question, reveal or reaction";
    const reason = trim25(sb?.why ? `${sb.why}` : `${i === 0 ? "Opener: " : ""}${why}.${repeat[i] ? " Repeats the previous conflict." : ""}${noSetup[i] ? " Reveal has no earlier hint." : ""}`);
    return { i, scene: b.u.scene, semWhy: sb?.why?.slice(0, 240), kind: b.u.kind, speaker: b.u.speaker, text: t0, start: b.start, end: b.end, dims: d, attention, features: feats, tags, reason, notes: notes[i] };
  });

  // second-by-second map (beat score at each second, 3-point smoothing)
  const n = Math.max(1, Math.ceil(total));
  const rawHeat = Array.from({ length: n }, (_, s) => (beats.find((b) => s + 0.5 < b.end) ?? beats[beats.length - 1]).attention);
  const heat = rawHeat.map((_, s) => clamp((rawHeat[Math.max(0, s - 1)] + rawHeat[s] + rawHeat[Math.min(n - 1, s + 1)]) / 3));
  const wmean = (f: (b: Beat) => number) => beats.reduce((s, b) => s + f(b) * (b.end - b.start), 0) / total;

  // ---------- drop-offs (rubric 7) ----------
  type Cause = "rule4" | "DD-05" | "DZ-A" | "DZ-B" | "DZ-C" | "repeat" | "TD-02" | "nosetup" | "TD-03" | "TD-01" | "DD-06" | "DD-01" | "DD-03" | "DD-04" | "rule2" | "rule1";
  const causes: { cause: Cause; text: string }[][] = beats.map(() => []);
  const add = (i: number, cause: Cause, text: string) => causes[i].push({ cause, text });
  beats.forEach((b, i) => {
    const prev = i >= 2 ? beats.slice(i - 2, i).map((x) => x.attention) : [], p = base[i].mid, f = F[i];
    const near = (k: number) => !!F[k] && (F[k].conflict || F[k].question || F[k].reveal);
    const sagOk = p >= 0.1 && p < 0.4 && (near(i - 1) || near(i) || near(i + 1)); // a neighbouring beat with conflict or a question keeps an exchange alive // 10-40%: a sag is normal unless there is also no conflict, question or stakes
    const aSag = te && prof === "A" && p >= 0.2 && p < 0.5 && b.dims.pace >= 50 && b.dims.clarity >= 50; // addendum 7.2: a short-comedy sag at 20-50% is normal unless Pace or Clarity is also low
    const rm = i ? beats.slice(0, i).reduce((a, c) => a + c.attention, 0) / i : null; // running mean of the beats so far
    if (!sagOk && !aSag && b.attention * M(p) < 50) add(i, "rule1", `score ${b.attention} x position ${M(p)} is below 50`);
    if (!aSag && prev.length && b.attention <= prev.reduce((a, c) => a + c, 0) / prev.length - 15) add(i, "rule2", "score is 15+ points below the previous two beats");
    if (repeat[i]) { if (!te) add(i, "repeat", "repeats earlier material with nothing new"); else if (rm !== null && b.attention <= rm - 15) add(i, "TD-02", "same question restated with nothing new"); }
    // v2.1 rule 5 (English): a DD-01/03/04 beat 10+ below the running mean is filler even when its absolute score is above 50
    if (!te && rm !== null && b.attention <= rm - 10) {
      const calm = !f.conflict && !f.confront;
      if (calm && TRAIN.test(b.text)) add(i, "DD-04", "instruction with no one challenged");
      else if (calm && DOMESTIC.test(b.text)) add(i, "DD-03", "money or household talk with no conflict for the lead");
      else if (f.exposition && p >= 0.1) add(i, "DD-01", "backstory explained, nothing new shown");
    }
    if (te && songNoPlot[i]) add(i, "TD-03", "song or montage with no story change");
    if (noSetup[i]) add(i, "nosetup", "reveal with no earlier hint");
  });
  // DZ-B (v2.1): 10%+ of runtime with no new fact, reveal, conflict turn or reaction. Telugu DZ-C: 20%+, and a bond moment also counts as live. TD-01: 3+ such beats in a row, flagged where a beat is 15+ below the running mean.
  const live = (f: F) => newFact(f) || f.conflict || f.reaction || f.bond;
  for (let i = 0; i < beats.length;) {
    if (live(F[i])) { i++; continue; }
    let j = i; while (j < beats.length && !live(F[j])) j++;
    const len = beats[j - 1].end - beats[i].start;
    if (len / total >= (te ? 0.2 : 0.1)) for (let k = i; k < j; k++) add(k, te ? "DZ-C" : "DZ-B", `${Math.round(len)}s with no new fact${te ? ", conflict or bond moment" : " or reaction"}`);
    else if (te && j - i >= 3) for (let k = i; k < j; k++) { const rmk = k ? beats.slice(0, k).reduce((a, c) => a + c.attention, 0) / k : null; if (rmk !== null && beats[k].attention <= rmk - 15) add(k, "TD-01", "logistics or small talk with no new question"); }
    i = j;
  }
  // DZ-A: exposition-only opening that runs past 10% of runtime
  { let j = 0; while (j < beats.length && base[j].start < 0.3 * total && !F[j].conflict && !F[j].question && !F[j].reveal && !F[j].confront) j++; // the 3-30% window
    if (!(te && prof === "B") && j > 0 && (openerExpo || F.slice(0, j).some((f) => f.exposition)) && beats[j - 1].end / total > 0.1) for (let k = 0; k < j; k++) add(k, "DZ-A", "opening is exposition with no conflict or question"); }
  // rule 4: nothing pays off in the last 20% (an unanswered high-stakes question in the final beat counts, per test-scripts.md section 4)
  const lastIdx = beats.map((b, i) => (base[i].mid >= 0.8 ? i : -1)).filter((i) => i >= 0);
  const li = beats.length - 1, endsOpen = (F[li].question || OPENASK.test(beats[li].text)) && !F[li].moral && !F[li].payoff && !RESOLVE.test(beats[li].text);
  if (!te && beats.length > 2 && lastIdx.length && !lastIdx.some((i) => F[i].payoff || F[i].reveal || F[i].moral) && !endsOpen) add(li, "rule4", "no payoff, reveal or moral resolution in the last 20%");

  // v2.1 rule 3 refinement (DD-05): a long confession or apology tail (10%+ of runtime) after the real payoff is a drop-off even though a payoff exists
  if (!te) { const k = F.map((f, i) => (f.payoff || f.reveal ? i : -1)).filter((i) => i >= 0).pop();
    if (k !== undefined && k < li) { const tail = beats.slice(k + 1); const tl = tail.reduce((a, c) => a + c.end - c.start, 0);
      if (tl / total >= 0.1 && !endsOpen && tail.every((_, x) => !F[k + 1 + x].question && !F[k + 1 + x].reveal && !F[k + 1 + x].payoff) && tail.some((_, x) => F[k + 1 + x].moral || F[k + 1 + x].confront)) tail.forEach((_, x) => add(k + 1 + x, "DD-05", `${Math.round(tl)}s of confession or apology after the payoff`)); } }
  // v2.1 cliff rule (DD-06; Telugu "post-payoff cliff"): after the highest-scoring beat the next one must open a question, conflict or reveal
  { const hi = beats.reduce((m, b, i) => (b.attention > beats[m].attention ? i : m), 0), nx = beats[hi + 1]; // shortcut: the rubric says "above 40", but the baseline Curiosity score is 45, so that would never fire; "raise" is read as above the baseline
    if (nx && !(nx.dims.curiosity > 45 || nx.dims.conflict > 45) && !causes[hi + 1].some((c) => c.cause === "DD-05")) add(hi + 1, "DD-06", "the beat after the peak opens no new question"); }
  const PRI: Cause[] = ["rule4", "DD-05", "DZ-A", "repeat", "TD-02", "nosetup", "TD-03", "TD-01", "DD-03", "DD-04", "DD-01", "DD-06", "DZ-B", "DZ-C", "rule2", "rule1"]; // the named pattern wins over the generic flat-run label
  const primary = causes.map((c) => PRI.find((p) => c.some((x) => x.cause === p)));
  const groups: number[][] = []; // contiguous beats with the same primary cause (repeats split at scene changes)
  beats.forEach((_, i) => { const c = primary[i]; if (!c) return; const g = groups[groups.length - 1], pi = g && g[g.length - 1];
    g && pi === i - 1 && primary[pi] === c && !(c === "repeat" && sceneOf[pi] !== sceneOf[i]) ? g.push(i) : groups.push([i]); });

  const dimName = { conflict: "Conflict", curiosity: "Curiosity", emotion: "Emotion", pace: "Pace", clarity: "Clarity" } as const;
  const patFor: Record<Cause, [string, string]> = { rule4: ["PAT-01", "Late payoff"], "DZ-A": ["DZ-A", "Early sag"], "DZ-B": ["DZ-B", "Long flat run"], repeat: ["DD-02", "Repeated humiliation or accusation"], "DD-05": ["DD-05", "Long closing tail"], "DD-06": ["DD-06", "Post-peak cliff"], "DD-01": ["DD-01", "Backstory or voiceover explanation"], "DD-03": ["DD-03", "Domestic or money-worry talk"], "DD-04": ["DD-04", "Training or instruction scene"], "DZ-C": ["DZ-C", "Long flat stretch"], "TD-01": ["TD-01", "Logistics or small-talk stretch"], "TD-02": ["TD-02", "Repeated doubt dialogue"], "TD-03": ["TD-03", "Music or montage without a story change"], nosetup: ["PAT-02", "Mid-story reveal"], rule2: ["DZ-A", "Early sag"], rule1: ["DZ-A", "Early sag"] };
  const HINT: Record<Cause, string> = { "DD-05": "moral resolution apology payoff", "DD-06": "reveal peak confrontation", "DD-01": "sag exposition backstory flat early", "DD-03": "sag dead zone flat", "DD-04": "sag dead zone flat", "DZ-C": "family bond sibling confession", "TD-01": "family bond domestic scolding", "TD-02": "confession argument jealousy relationship", "TD-03": "musical set piece song", rule4: "payoff reveal moral resolution late", "DZ-A": "sag exposition backstory flat early", "DZ-B": "sag dead zone flat", repeat: "humiliation repeated bully", nosetup: "reveal hidden secret", rule2: "sag", rule1: "sag" };
  const nTotal = REFS.length;
  const cite = (id: string) => { const d = [...DD_DEFS, ...TD_DEFS].find((x) => x.id === id); return d ? " " + (id === "DD-06" || id === "TD-05" ? cliffText(d.videos[0]) : zoneText(d.videos[0])) : ""; };
  const dropoffs: DropOff[] = groups.map((g) => {
    const bs = g.map((i) => beats[i]), dur = bs.reduce((s, b) => s + b.end - b.start, 0);
    const cause = primary[g[0]]!;
    const dm = (k: keyof typeof dimName) => bs.reduce((s, b) => s + b.dims[k] * (b.end - b.start), 0) / dur;
    const weak = (Object.keys(dimName) as (keyof typeof dimName)[]).sort((a, b) => dm(a) - dm(b)).filter((k) => dm(k) < 50).slice(0, 2);
    const [pid, pname] = te && cause === "DD-06" ? ["TD-05", "Post-payoff cliff"] : patFor[cause], pc = countOf(pid);
    const a0 = g[0], a1 = g[g.length - 1], rng = a0 === a1 ? `beat ${a0}` : `beats ${a0}-${a1}`, secs = Math.round(bs[bs.length - 1].end - bs[0].start);
    const att = clamp(bs.reduce((s, b) => s + b.attention * (b.end - b.start), 0) / dur);
    const text: Record<Cause, [string, string]> = {
      rule4: [`Nothing pays off in the final 20%. ${countOf("PAT-01").count} of ${nTotal} library videos end on a reveal, payoff or moral beat.`, "Add a payoff, reveal or moral beat in the last 20% that answers an earlier question."],
      "DZ-A": [`${rng[0].toUpperCase() + rng.slice(1)} explain background with no one pushing back. ${countOf("DZ-A").count} of ${nTotal} library videos sag early, so add a question or a stake here.`, "Start on the conflict and fold the background into dialogue."],
      "DZ-B": [`About ${secs} seconds pass with no new fact or reaction. Cut a line or add a beat.`, "Cut 20-30% of these beats or add a question."],
      repeat: [`DD-02 repeats the conflict in ${rng} with nothing new.${cite("DD-02")}`, "Change the stakes with a new witness, object or consequence, or replace the repeat with a reaction or a hint."],
      "DD-05": [`DD-05 closing tail: about ${secs}s of apology after the payoff.${cite("DD-05")}`, "End on the payoff line or a last-line reveal."],
      "DD-06": [`${te ? "TD-05 post-payoff" : "DD-06 post-peak"} cliff: beat ${a0} opens no new question.${cite(te ? "TD-05" : "DD-06")}`, "End the peak beat on an unanswered question."],
      "DD-01": [`DD-01 backstory in ${rng} explains instead of showing.${cite("DD-01")}`, "Turn the explanation into a scene or a message the character receives."],
      "DD-03": [`DD-03 money or household talk in ${rng}, no conflict for the lead.${cite("DD-03")}`, "Cut it, or let the lead overhear it and react."],
      "DD-04": [`DD-04 instruction in ${rng} with no one challenged.${cite("DD-04")}`, "Add an interruption or a challenge mid-lesson."],
      "DZ-C": [`DZ-C: about ${secs}s with no new fact, conflict or bond moment.${cite("TD-01")}`, "Add a bonding or emotional-statement line before the flat stretch."],
      "TD-01": [`TD-01 logistics stretch in ${rng}, no new question.${cite("TD-01")}`, "Cut the logistics, or merge it into a scene with a bond line or a hint of conflict."],
      "TD-02": [`TD-02 same question restated in ${rng}.${cite("TD-02")}`, "Replace the repeated question with a new fact (a photo, a message, a witness)."],
      "TD-03": [`TD-03 song or montage in ${rng} changes nothing in the story.${cite("TD-03")}`, "Let the music underscore a scene where something changes (a decision, a look, a reveal)."],
      nosetup: [`The reveal in ${rng} has no earlier hint. Plant the question around 40% so the reveal has something to answer.`, "Add an earlier hint at about 40% of runtime."],
      rule2: [`Beat ${a0} drops 15+ points below the beats before it (${att}/100).`, "Add a new fact, reaction or open question here."],
      rule1: [p0(bs) ? `The first 3 seconds are setup. In L5 and L10 the first beat is a conflict. Open on the moment.` : `${att}/100 at ${mmss(bs[0].start)}${weak.length ? ": weak " + weak.map((k) => `${dimName[k]} ${Math.round(dm(k))}`).join(", ") : ""}. Add conflict, a question or stakes.`, p0(bs) ? "Start on the conflict and fold the background into dialogue." : "Add exactly one new fact, reaction, confrontation line or open question."],
    };
    function p0(x: Beat[]) { return x[0].i === 0 && cause === "rule1" && base[0].mid < 0.1; }
    const refs = retrieve(`${HINT[cause]} ${bs.map((b) => b.text).join(" ")}`, 3, te ? "te" : "en").map((p) => ({
      id: p.ref, title: [...REFS, ...TE_REFS].find((r) => r.id === p.ref)!.title, url: watchUrl(p.ref, p.tSec), tag: p.tag, note: p.note, status: "observed (real Most Replayed curve)",
      positionNote: `at ${p.pos}% of runtime (about ${mmss(p.tSec)}), replay height ${p.h}/100`,
    }));
    return {
      start: bs[0].start, end: bs[bs.length - 1].end, excerpt: bs.map((b) => (b.speaker ? `${b.speaker}: ` : "") + b.text).join(" / ").slice(0, 220),
      attention: att, weakDims: weak.map((k) => dimName[k]), pattern: pid, patternName: pname, cause, tags: bs.flatMap((b) => b.tags).filter((x, i, a) => a.indexOf(x) === i),
      reason: trim25(text[cause][0]) + (bs.find((b) => b.semWhy) ? ` Model note: ${trim25(bs.find((b) => b.semWhy)!.semWhy!)}` : ""), fix: text[cause][1],
      refs, confidence: pc.label.startsWith("strong") || pc.label.startsWith("moderate") ? "medium" : "low", evidenceLabel: `${pid}: ${pc.count} of ${pc.total} library videos, ${pc.label}`, beatIdx: g,
    };
  });
  const dropoffCount = dropoffs.length;
  dropoffs.sort((a, b) => a.attention - b.attention);

  // ---------- script-level scores ----------
  const penalised = dropoffs.filter((d) => !(te && d.start >= 0.9 * total)).length; // Telugu: drop-offs in the last 10% do not count (quiet endings are normal)
  const retention = clamp(wmean((b) => b.attention) - Math.min(20, 4 * penalised)); // rubric 7 + v2.1: minus 4 per drop-off, total penalty capped at 20
  const hookRaw = beats[0].dims.hook;
  const hook = clamp(hookRaw);
  const L = beats[li], lf = F[li];
  const resolves = (lf.moral || lf.payoff || RESOLVE.test(L.text)) && !lf.question && !OPENASK.test(L.text);
  const cliffRule = (L.dims.curiosity + L.dims.conflict) / 2 - (resolves && !(te && (lf.moral || lf.rel || lf.bond)) ? 15 : 0) + (lf.separate ? 5 : 0);
  const cliffhanger = clamp(sem ? 0.5 * cliffRule + 0.5 * (0.6 * sem.cliffhanger + 0.4 * sem.nextEpisode) : cliffRule);
  const unlock = clamp(sem ? 0.45 * cliffhanger + 0.25 * retention + 0.15 * hook + 0.15 * sem.nextEpisode : 0.5 * cliffhanger + 0.3 * retention + 0.2 * hook);
  // Modeled survival: per-second abandonment hazard rises as predicted attention falls (uncalibrated; constants in HAZARD).
  let S = 1;
  const hz = heat.map((v, s) => Math.min(0.5, (HAZARD.min + (HAZARD.max - HAZARD.min) * Math.pow(1 - v / 100, HAZARD.gamma)) * (s < 3 ? 1 + (1 - hook / 100) : 1)));
  const survival = hz.map((h) => { S *= 1 - h; return Math.round(S * 1000) / 10; });
  const early = Math.round((1 - survival[Math.min(2, n - 1)] / 100) * 1000) / 10;

  // ---------- patterns shown + findings ----------
  const inRange = (a: number, b: number) => (i: number) => base[i].mid >= a && base[i].mid < b;
  const shown = new Set<string>();
  beats.forEach((_, i) => {
    const f = F[i];
    if (base[i].mid >= 0.8 && (f.payoff || f.reveal || f.moral)) shown.add("PAT-01");
    if (f.reveal && inRange(0.2, 0.8)(i)) shown.add("PAT-02");
    if (f.rel) shown.add("PAT-03");
    if (f.confront) shown.add("PAT-04");
    if (f.humil || f.physical) shown.add("PAT-05");
    if (base[i].mid >= 0.05 && base[i].mid <= 0.2 && (f.conflict || f.reveal || f.question)) shown.add("PAT-06");
    if (f.crisis && base[i].mid >= 0.6 && base[i].mid <= 0.8) shown.add("PAT-07");
  });
  const patterns = patternCounts().filter((p) => shown.has(p.id)).map((p) => ({ id: p.id, name: p.name, count: p.count, total: p.total, label: p.label }));
  base.forEach((b, i) => { if (noSetup[i]) findings.push({ pattern: "PAT-02", text: `The reveal at ${mmss(b.start)} has no earlier hint or conflict to set it up.` }); });
  const totalWords = base.reduce((s, b) => s + b.w, 0);
  if (totalWords < 30) findings.push({ pattern: "INFO", text: `Very short script (${totalWords} words, about ${Math.round(total)}s): scores are unreliable. Aim for 100+ words.` });
  if (total > 150) findings.push({ pattern: "INFO", text: `This runs about ${Math.round(total)}s. The rubric targets 1-2 minute episodes.` });
  const safety = safetyFlag(src);
  if (safety) findings.push({ pattern: "SAFETY", text: "This script contains a self-harm theme. It was scored, but AI rewrites are blocked for it and any rewrite needs a human, with no graphic or glorified treatment." });
  if (te) findings.push({ pattern: "INFO", text: `Telugu mode, profile ${prof} (${prof === "A" ? "short comedy, under about 15 min" : "long-form drama or romance"}, chosen from the estimated runtime). Quiet endings are not penalised, and the English late-payoff rule is not used.` });
  if (!sem && lang.experimental) findings.push({ pattern: "INFO", text: lang.note });

  return {
    totalSec: total, beats, heat, rubricVersion: RUBRIC_VERSION, mode: sem ? "hybrid" : "rules", language: lang, teProfile: te ? prof : undefined,
    survival, swipeRisk: hz.map((h) => Math.round(h * 1000) / 10), earlySwipeRisk: early, modeledCompletion: survival[n - 1],
    scores: { retention, hook, cliffhanger, unlock }, band: retention >= 80 ? "strong" : retention >= 60 ? "workable" : "at risk",
    dims: { hook, conflict: clamp(wmean((b) => b.dims.conflict)), curiosity: clamp(wmean((b) => b.dims.curiosity)), emotion: clamp(wmean((b) => b.dims.emotion)), pace: clamp(wmean((b) => b.dims.pace)), clarity: clamp(wmean((b) => b.dims.clarity)) },
    patterns, dropoffs: dropoffs.slice(0, 5), dropoffCount, findings, safety, confidence: "low", disclaimer: DISCLAIMER, methodNote: METHOD_NOTE, timing: "estimated",
  };
}

// Pure GTM logic. Seeds come from icp.md (research leads from press coverage, NOT verified prospects). Fit scoring is a transparent checklist, not a prediction.
export type Tri = boolean | undefined; // undefined = unknown, never assumed
export interface FitInputs { vertical: Tri; english: Tri; volume: Tri; usBased: Tri; publishing: Tri; writersRoom: Tri; longFormOnly: Tri; inHouseAnalytics: Tri }
export interface Lead { name: string; kind: "studio" | "platform" | "facility"; reported: string; fit: FitInputs }

const W: [keyof FitInputs, number, string][] = [
  ["vertical", 25, "makes vertical/micro-drama series"], ["english", 20, "English-language output"], ["volume", 20, "produces at volume"],
  ["usBased", 15, "US-based (LA/NY first)"], ["publishing", 10, "already publishing (has felt drop-off)"], ["writersRoom", 10, "writers' room of roughly 3-15"],
];
const NEG: [keyof FitInputs, number, string][] = [["longFormOnly", 30, "long-form only"], ["inHouseAnalytics", 15, "likely has in-house retention analytics"]];

export function scoreFit(f: FitInputs) {
  let score = 0; const reasons: string[] = [], unknown: string[] = [];
  for (const [k, w, t] of W) { if (f[k] === true) { score += w; reasons.push(`+${w} ${t}`); } else if (f[k] === undefined) unknown.push(t); }
  if (f.english === false) { score -= 40; reasons.push("-40 non-English (out of scope)"); }
  for (const [k, w, t] of NEG) if (f[k] === true) { score -= w; reasons.push(`-${w} ${t}`); }
  return { score: Math.max(0, Math.min(100, score)), reasons, unknown };
}

const u = (p: Partial<FitInputs>): FitInputs => ({ vertical: undefined, english: undefined, volume: undefined, usBased: undefined, publishing: undefined, writersRoom: undefined, longFormOnly: undefined, inHouseAnalytics: undefined, ...p });
// Only facts stated in icp.md are set; everything else stays unknown.
export const SEEDS: Lead[] = [
  { name: "New Short Media (5X Media)", kind: "studio", reported: "New vertical-drama studio named in trade coverage.", fit: u({ vertical: true }) },
  { name: "aTwist", kind: "studio", reported: "New studio founded by ex-NBCU/Showtime/WBD/ABC executives.", fit: u({ vertical: true }) },
  { name: "BuzzFeed Studios x muVpix", kind: "studio", reported: "100+ vertical titles announced.", fit: u({ vertical: true, volume: true }) },
  { name: "DramaWave", kind: "platform", reported: "WGA-represented writing staff of 27 (unionised studio).", fit: u({ vertical: true, writersRoom: false }) },
  { name: "Holywater / My Drama (Fox stake)", kind: "platform", reported: "Fox committed to 200+ vertical titles over two years.", fit: u({ vertical: true, volume: true }) },
  { name: "ReelShort", kind: "platform", reported: "Reported to skew toward English-language US originals.", fit: u({ vertical: true, english: true, publishing: true }) },
  { name: "Sunset Studios (Las Palmas lot)", kind: "facility", reported: "Built vertical-ready sets. A production facility, so probably not the buyer.", fit: u({ usBased: true }) },
];

export const SEGMENTS = [
  { segment: "Vertical-drama studios and production labels (US, English)", priority: "1 Primary", why: "Pay for shoot days; a weak episode costs real money. Volume makes a fast pre-shoot check useful.", roles: "Head of production, showrunner, head of content, creative executive; story editor or head writer as the daily user", angle: "A pre-shoot second opinion across many scripts: show the weakest episode in a batch, with the reason a writer can read. Predictions, not facts." },
  { segment: "Platform / app originals teams", priority: "2 Secondary", why: "Greenlight series and watch churn, but probably have internal analytics and long sales cycles.", roles: "Head of originals, content strategy lead", angle: "A pre-greenlight check that complements their post-release analytics." },
  { segment: "Streamer vertical channels (Disney+, Paramount+, Netflix, Peacock)", priority: "3 Later", why: "Early and mostly not vertical-first originals yet.", roles: "Vertical or short-form programming leads", angle: "Watch, do not pitch yet." },
  { segment: "Indie creators, film-school and screenwriting communities", priority: "Reach, low pay", why: "High volume, low willingness to pay. Good for demos and feedback.", roles: "Writers", angle: "Free demo scoring a public or our own script." },
  { segment: "Magicroll's current customers extending into scripted shorts", priority: "Warm", why: "Already customers; Magicroll's site shows no micro-drama segment today.", roles: "Their content leads", angle: "Via Magicroll's network, with their consent." },
];
export const TRIGGERS = ["An episode flopped early and nobody can say why", "Locking scripts before a costly shoot day", "Launching a series or format", "Scaling to more scripts per week than writers can gut-check", "New entrants raising the bar"];
export const GUARDRAILS = "Guild writers may want decision support that does not judge individual writers; check WGA AI provisions. Cold email is regulated (CAN-SPAM in the US): confirm rules before sending. Nothing here sends anything.";

// ---------- discovery (LangSearch results) ----------
export interface Candidate { name: string; url: string; host: string; snippet: string; kind: "company?" | "news/article"; fit: FitInputs; score: number; reasons: string[]; unknown: string[] }
const NEWS = /(variety|deadline|hollywoodreporter|thewrap|cnbc|forbes|reuters|bloomberg|techcrunch|wikipedia|youtube|reddit|medium|linkedin|facebook|instagram|x|twitter)\.(com|org)$/;
export const hostOf = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; } };
export function heuristicFit(text: string): FitInputs {
  const t = text.toLowerCase();
  return u({
    vertical: /vertical|micro-?drama|microdrama|short drama|mini-?series/.test(t) || undefined,
    volume: /\b\d{2,}\+?\s+(titles|series|episodes|shows)|slate|per week|a day/.test(t) || undefined,
    usBased: /los angeles|\bla\b|new york|\bnyc\b|hollywood|\busa\b|united states|burbank|atlanta/.test(t) || undefined,
    english: /\benglish\b/.test(t) ? true : undefined,
  });
}
export function toCandidates(j: any): Candidate[] {
  return (j?.data?.webPages?.value ?? []).filter((v: any) => typeof v?.url === "string").map((v: any) => {
    const host = hostOf(v.url), text = `${v.name ?? ""} ${v.snippet ?? ""}`, fit = heuristicFit(text), s = scoreFit(fit);
    return { name: String(v.name ?? host).slice(0, 120), url: v.url, host, snippet: String(v.snippet ?? "").replace(/\s+/g, " ").slice(0, 260), kind: NEWS.test(host) ? "news/article" : "company?", fit, ...(NEWS.test(host) ? { score: 0, reasons: ["news or social page: a source to read, not a prospect"], unknown: [] } : s) };
  });
}

// ---------- contacts (Hunter) ----------
export const DOMAIN_RE = /^(?=.{4,253}$)([a-z0-9-]+\.)+[a-z]{2,}$/i;
const ROLE = /(head|director|vp|vice president|producer|showrunner|content|creative|writer|editor|founder|chief|ceo|originals|programming)/i;
export interface Person { name: string; position: string; email: string; confidence: number }
export function toPeople(j: any): Person[] {
  return (j?.data?.emails ?? []).filter((e: any) => e?.type === "personal" && ROLE.test(String(e.position ?? "")))
    .map((e: any) => ({ name: `${e.first_name ?? ""} ${e.last_name ?? ""}`.trim(), position: String(e.position), email: String(e.value), confidence: Number(e.confidence ?? 0) })) // phone, social links and sources are dropped on purpose
    .sort((a: Person, b: Person) => b.confidence - a.confidence).slice(0, 8);
}

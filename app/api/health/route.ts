export const runtime = "nodejs";
type S = { name: string; status: "connected" | "configured (not tested)" | "unconfigured" | "unavailable" | "rate-limited"; detail: string };
const probe = async (url: string, headers: Record<string, string> = {}): Promise<Pick<S, "status" | "detail">> => {
  try {
    const r = await fetch(url, { headers, signal: AbortSignal.timeout(8000) });
    if (r.ok) return { status: "connected", detail: "Minimal test request succeeded." };
    return { status: r.status === 429 ? "rate-limited" : "unavailable", detail: `HTTP ${r.status}` };
  } catch (e) { return { status: "unavailable", detail: (e as Error).message }; }
};
export async function GET() {
  const e = process.env;
  const rows: [string, string, string, (() => Promise<Pick<S, "status" | "detail">>)?][] = [
    ["Gemini", "GEMINI_API_KEY", "AI rewrites", () => probe("https://generativelanguage.googleapis.com/v1beta/models?pageSize=1", { "x-goog-api-key": e.GEMINI_API_KEY! })],
    ["Anthropic", "ANTHROPIC_API_KEY", "AI rewrites (fallback)"],
    ["OpenRouter", "OPENROUTER_API_KEY", "AI rewrites (fallback)"],
    ["YouTube Data API", "YOUTUBE_API_KEY", "Reference metadata refresh and add-by-URL", () => probe(`https://www.googleapis.com/youtube/v3/videos?part=id&id=zyNUr4LWfoc&key=${e.YOUTUBE_API_KEY}`)],
    ["YouTube Analytics (OAuth)", "YOUTUBE_ANALYTICS_CLIENT_ID", "Not built"],
    ["Neon Postgres", "DATABASE_URL", "Not used: scripts are not stored"],
    ["LangSearch", "LANGSEARCH_API_KEY", "Market Intelligence: company discovery"],
    ["Hunter", "HUNTER_API_KEY", "Market Intelligence: contact lookup (on demand)"],
    ["Firecrawl / Apify / Apollo", "FIRECRAWL_API_KEY", "Not used in this build"],
  ];
  const out: S[] = await Promise.all(rows.map(async ([name, key, use, p]) => {
    if (!e[key]) return { name, status: "unconfigured" as const, detail: `${use}. Set ${key}.` };
    const r = p ? await p() : { status: "configured (not tested)" as const, detail: "Key present; no live check implemented." };
    return { name, ...r, detail: `${use}. ${r.detail}` };
  }));
  return Response.json(out);
}

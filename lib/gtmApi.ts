import { DOMAIN_RE, toCandidates, toPeople, type Candidate, type Person } from "./gtm.ts";
export async function langsearch(query: string): Promise<Candidate[]> {
  const k = process.env.LANGSEARCH_API_KEY;
  if (!k) throw new Error("LANGSEARCH_API_KEY is not configured.");
  const r = await fetch("https://api.langsearch.com/v1/web-search", { method: "POST", headers: { authorization: `Bearer ${k}`, "content-type": "application/json" }, body: JSON.stringify({ query, freshness: "oneYear", summary: false, count: 8 }), signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(r.status === 429 ? "LangSearch rate limit reached." : `LangSearch error ${r.status}.`);
  return toCandidates(await r.json());
}
export async function hunterContacts(domain: string): Promise<Person[]> {
  const k = process.env.HUNTER_API_KEY;
  if (!k) throw new Error("HUNTER_API_KEY is not configured.");
  if (!DOMAIN_RE.test(domain)) throw new Error("Enter a plain domain like example.com.");
  const r = await fetch(`https://api.hunter.io/v2/domain-search?domain=${encodeURIComponent(domain)}&limit=20`, { headers: { "X-API-KEY": k }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(r.status === 429 ? "Hunter rate or credit limit reached." : `Hunter error ${r.status}.`);
  return toPeople(await r.json());
}

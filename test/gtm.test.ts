import test from "node:test";
import assert from "node:assert/strict";
import { scoreFit, SEEDS, toCandidates, toPeople, DOMAIN_RE, heuristicFit } from "../lib/gtm.ts";
import { parseVideoId, isoToSec, fmtSec, fetchVideos } from "../lib/youtube.ts";
import { hunterContacts } from "../lib/gtmApi.ts";

test("parseVideoId handles URL forms and rejects junk", () => {
  const id = "JNb_qfFYPk4";
  for (const s of [id, `https://www.youtube.com/watch?v=${id}&t=5`, `youtu.be/${id}`, `https://youtube.com/shorts/${id}`, `https://m.youtube.com/embed/${id}`]) assert.equal(parseVideoId(s), id, s);
  for (const s of ["", "hello", "https://evil.com/watch?v=" + id, "https://youtube.com/watch?v=short"]) assert.equal(parseVideoId(s), null, s);
});
test("duration parsing", () => { assert.equal(isoToSec("PT10M56S"), 656); assert.equal(fmtSec(656), "10:56"); assert.equal(fmtSec(3725), "1:02:05"); assert.equal(isoToSec("junk"), 0); });
test("fetchVideos maps metadata, flags missing ids and short form, keeps key out of the URL", async () => {
  const old = { f: globalThis.fetch, k: process.env.YOUTUBE_API_KEY }; process.env.YOUTUBE_API_KEY = "k"; let seen: { url: string; h: any } | undefined;
  globalThis.fetch = (async (url: string, o: any) => { seen = { url, h: o.headers }; return { ok: true, json: async () => ({ items: [{ id: "aaaaaaaaaaa", snippet: { title: "T", channelTitle: "C", publishedAt: "2026-01-01T00:00:00Z" }, statistics: { viewCount: "5" }, contentDetails: { duration: "PT45S" } }] }) }; }) as any;
  try {
    const r = await fetchVideos(["aaaaaaaaaaa", "bbbbbbbbbbb"]);
    assert.equal(r.items[0].views, 5); assert.equal(r.items[0].comments, null); assert.equal(r.items[0].shortForm, true); assert.deepEqual(r.missing, ["bbbbbbbbbbb"]);
    assert.ok(!seen!.url.includes("key=") && seen!.h["x-goog-api-key"] === "k");
  } finally { globalThis.fetch = old.f; old.k === undefined ? delete process.env.YOUTUBE_API_KEY : (process.env.YOUTUBE_API_KEY = old.k); }
});
test("fit score: unknown is not assumed true; non-English is penalised; seeds stay honest", () => {
  const blank = scoreFit({} as any);
  assert.equal(blank.score, 0); assert.ok(blank.unknown.length === 6);
  assert.ok(scoreFit({ vertical: true, english: false } as any).score < scoreFit({ vertical: true, english: true } as any).score);
  for (const s of SEEDS) { const f = scoreFit(s.fit); assert.ok(f.score >= 0 && f.score <= 100 && f.unknown.length > 0, s.name); }
});
test("discovery parsing tolerates bad payloads and labels news sites", () => {
  assert.deepEqual(toCandidates({}), []); assert.deepEqual(toCandidates(null), []);
  const c = toCandidates({ data: { webPages: { value: [{ name: "Studio", url: "https://acme-vertical.com/x", snippet: "Vertical drama studio in Los Angeles, 40+ series" }, { name: "News", url: "https://variety.com/a", snippet: "" }, { url: 42 }] } } });
  assert.equal(c.length, 2); assert.equal(c[0].kind, "company?"); assert.equal(c[1].kind, "news/article"); assert.ok(c[0].score > c[1].score);
  assert.equal(heuristicFit("nothing here").vertical, undefined);
});
test("contacts: role filter, personal only, no phone or social fields leak", () => {
  const p = toPeople({ data: { emails: [
    { type: "personal", first_name: "A", last_name: "B", position: "Head of Production", value: "a@x.com", confidence: 90, phone_number: "123", linkedin: "u" },
    { type: "generic", value: "info@x.com", position: "Head of Production" }, { type: "personal", first_name: "C", position: "Accountant", value: "c@x.com" }] } });
  assert.equal(p.length, 1); assert.deepEqual(Object.keys(p[0]).sort(), ["confidence", "email", "name", "position"]);
  assert.ok(DOMAIN_RE.test("example.com") && !DOMAIN_RE.test("http://x.com") && !DOMAIN_RE.test("a b.com"));
});
test("hunter: rejects bad domain before any request", async () => {
  const old = { f: globalThis.fetch, k: process.env.HUNTER_API_KEY }; process.env.HUNTER_API_KEY = "k"; let called = false; globalThis.fetch = (async () => { called = true; return {} as any; }) as any;
  try { await assert.rejects(() => hunterContacts("not a domain"), /plain domain/); assert.equal(called, false); } finally { globalThis.fetch = old.f; old.k === undefined ? delete process.env.HUNTER_API_KEY : (process.env.HUNTER_API_KEY = old.k); }
});

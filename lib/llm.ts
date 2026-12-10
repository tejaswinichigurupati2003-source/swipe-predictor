// Server-only LLM access. Providers are tried in order; keys never leave the server.
const T = 45_000;
export type Provider = "gemini" | "anthropic" | "openrouter";
export const configured = (): Provider[] =>
  (["gemini", "anthropic", "openrouter"] as Provider[]).filter((p) => !!process.env[`${p.toUpperCase()}_API_KEY`]);

async function post(url: string, headers: Record<string, string>, body: unknown): Promise<any> {
  let last: unknown;
  for (let a = 0; a < 2; a++) { // one bounded retry on 429/5xx
    const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(T) });
    if (r.ok) return r.json();
    last = new Error(`${r.status} ${(await r.text()).slice(0, 200)}`);
    if (r.status !== 429 && r.status < 500) break;
    await new Promise((s) => setTimeout(s, 1500));
  }
  throw last;
}

export async function askJson(prompt: string): Promise<{ text: string; provider: Provider }> {
  const errs: string[] = [];
  for (const p of configured()) {
    try {
      const e = process.env;
      if (p === "gemini") {
        const m = e.GEMINI_MODEL || "gemini-2.5-flash";
        const j = await post(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, { "x-goog-api-key": e.GEMINI_API_KEY! },
          { contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json", temperature: 0.4 } });
        return { text: j.candidates[0].content.parts[0].text, provider: p };
      }
      if (p === "anthropic") {
        const j = await post("https://api.anthropic.com/v1/messages", { "x-api-key": e.ANTHROPIC_API_KEY!, "anthropic-version": "2023-06-01" },
          { model: e.ANTHROPIC_MODEL || "claude-sonnet-5-5", max_tokens: 4000, messages: [{ role: "user", content: prompt }] });
        return { text: j.content[0].text, provider: p };
      }
      const j = await post("https://openrouter.ai/api/v1/chat/completions", { authorization: `Bearer ${e.OPENROUTER_API_KEY}` },
        { model: e.OPENROUTER_MODEL || "google/gemini-2.5-flash", messages: [{ role: "user", content: prompt }] });
      return { text: j.choices[0].message.content, provider: p };
    } catch (err) { errs.push(`${p}: ${(err as Error).message}`); }
  }
  throw new Error(errs.length ? errs.join(" | ") : "No LLM key configured.");
}

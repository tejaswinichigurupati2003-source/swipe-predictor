// Server-only LLM access. Providers are tried in order within one overall deadline; keys never leave the server.
export type Provider = "gemini" | "anthropic" | "openrouter";
export const configured = (): Provider[] =>
  (["gemini", "anthropic", "openrouter"] as Provider[]).filter((p) => !!process.env[`${p.toUpperCase()}_API_KEY`]);
export const modelOf = (p: Provider) => {
  const e = process.env;
  return p === "gemini" ? e.GEMINI_MODEL || "gemini-2.5-flash" : p === "anthropic" ? e.ANTHROPIC_MODEL || "claude-sonnet-5-5" : e.OPENROUTER_MODEL || "google/gemini-2.5-flash";
};

async function post(url: string, headers: Record<string, string>, body: unknown, ms: number): Promise<any> {
  const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 160)}`);
  return r.json();
}

export interface AskOpts { order?: Provider[]; deadlineMs?: number; exclude?: Provider[]; temperature?: number }
// One attempt per provider, then fall through to the next; stops when the deadline is spent (keeps us inside serverless limits).
export async function askJson(prompt: string, o: AskOpts = {}): Promise<{ text: string; provider: Provider; model: string }> {
  const end = Date.now() + (o.deadlineMs ?? 40_000), errs: string[] = [];
  const have = configured().filter((p) => !o.exclude?.includes(p));
  const order = o.order ? o.order.filter((p) => have.includes(p)) : have;
  for (const p of order) {
    const left = end - Date.now();
    if (left < 3000) { errs.push("deadline reached"); break; }
    const ms = Math.min(left, 25_000), e = process.env;
    try {
      if (p === "gemini") {
        const j = await post(`https://generativelanguage.googleapis.com/v1beta/models/${modelOf(p)}:generateContent`, { "x-goog-api-key": e.GEMINI_API_KEY! },
          { contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json", temperature: o.temperature ?? 0.2, ...(/flash/i.test(modelOf(p)) ? { thinkingConfig: { thinkingBudget: 0 } } : {}) } }, ms); // flash models: no hidden thinking time, keeps calls inside the serverless limit
        return { text: j.candidates[0].content.parts[0].text, provider: p, model: modelOf(p) };
      }
      if (p === "anthropic") {
        const j = await post("https://api.anthropic.com/v1/messages", { "x-api-key": e.ANTHROPIC_API_KEY!, "anthropic-version": "2023-06-01" },
          { model: modelOf(p), max_tokens: 4000, temperature: o.temperature ?? 0.2, messages: [{ role: "user", content: prompt }] }, ms);
        return { text: j.content[0].text, provider: p, model: modelOf(p) };
      }
      const j = await post("https://openrouter.ai/api/v1/chat/completions", { authorization: `Bearer ${e.OPENROUTER_API_KEY}` },
        { model: modelOf(p), temperature: o.temperature ?? 0.2, messages: [{ role: "user", content: prompt }] }, ms);
      return { text: j.choices[0].message.content, provider: p, model: modelOf(p) };
    } catch (err) { errs.push(`${p}: ${(err as Error).message}`); }
  }
  throw new Error(errs.length ? errs.join(" | ") : "No LLM key configured.");
}

export const parseJson = (t: string) => JSON.parse(t.trim().replace(/^```(?:json)?\s*|\s*```$/g, ""));

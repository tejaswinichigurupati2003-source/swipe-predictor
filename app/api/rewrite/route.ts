import { rewrite } from "../../../lib/rewrite.ts";
import { configured } from "../../../lib/llm.ts";
export const runtime = "nodejs";
export const maxDuration = 60;
export async function POST(req: Request) {
  try {
    const { script, mode, consent } = await req.json();
    if (typeof script !== "string" || script.length > 20000) throw new Error("Provide a script under 20,000 characters.");
    if (mode === "ai") {
      if (!consent) throw new Error("Tick the consent box: AI rewrite sends this script to a third-party model provider.");
      if (!configured().length) throw new Error("No GEMINI_API_KEY, ANTHROPIC_API_KEY or OPENROUTER_API_KEY is configured. Use the rule-based edit instead.");
    }
    return Response.json(await rewrite(script, mode === "ai" ? "ai" : "rules"));
  } catch (e) { return Response.json({ error: (e as Error).message }, { status: 400 }); }
}

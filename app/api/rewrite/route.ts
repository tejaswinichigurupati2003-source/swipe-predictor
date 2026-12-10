import { rewrite, type Focus } from "../../../lib/rewrite.ts";
import { configured } from "../../../lib/llm.ts";
import { limited } from "../../../lib/limit.ts";
export const runtime = "nodejs";
export const maxDuration = 60;
const FOCI = ["auto", "hook", "exposition", "stakes", "pacing", "cliffhanger", "beat"];
export async function POST(req: Request) {
  if (limited(req, "rewrite", 12)) return Response.json({ error: "Too many requests. Wait a minute." }, { status: 429 });
  try {
    const { script, mode, consent, focus = "auto", beat } = await req.json();
    if (typeof script !== "string" || script.length > 20000) throw new Error("Provide a script under 20,000 characters.");
    if (!FOCI.includes(focus)) throw new Error("Unknown focus.");
    if (focus === "beat" && !Number.isInteger(beat)) throw new Error("Pick a beat number.");
    if (mode === "ai") {
      if (!consent) throw new Error("Tick the consent box: AI rewrite sends this script to a third-party model provider.");
      if (!configured().length) throw new Error("No GEMINI_API_KEY, ANTHROPIC_API_KEY or OPENROUTER_API_KEY is configured. Use the rule-based edit instead.");
    }
    return Response.json(await rewrite(script, mode === "ai" ? "ai" : "rules", focus as Focus, beat));
  } catch (e) { return Response.json({ error: (e as Error).message }, { status: 400 }); }
}

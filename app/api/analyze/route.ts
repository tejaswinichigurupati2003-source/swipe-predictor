import { analyze } from "../../../lib/score.ts";
import { analyzeAll } from "../../../lib/semantic.ts";
import { limited } from "../../../lib/limit.ts";
export const runtime = "nodejs";
export const maxDuration = 60;
// Scripts are scored in memory and never stored or logged. semantic:true adds one structured LLM call (sent to the provider).
export async function POST(req: Request) {
  if (limited(req, "analyze", 40)) return Response.json({ error: "Too many requests. Wait a minute." }, { status: 429 });
  try {
    const { script, semantic } = await req.json();
    if (typeof script !== "string" || script.length > 20000) throw new Error("Provide a script under 20,000 characters.");
    if (!semantic) return Response.json({ ...analyze(script), semantic: { status: "unavailable", error: "Not requested." } });
    const { analyses, info } = await analyzeAll([script]);
    return Response.json({ ...analyses[0], semantic: info });
  } catch (e) { return Response.json({ error: (e as Error).message }, { status: 400 }); }
}

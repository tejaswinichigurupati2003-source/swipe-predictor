import { analyze } from "../../../lib/score.ts";
export const runtime = "nodejs";
// Scripts are scored in memory and never stored or logged.
export async function POST(req: Request) {
  try {
    const { script } = await req.json();
    if (typeof script !== "string" || script.length > 20000) throw new Error("Provide a script under 20,000 characters.");
    return Response.json(analyze(script));
  } catch (e) { return Response.json({ error: (e as Error).message }, { status: 400 }); }
}

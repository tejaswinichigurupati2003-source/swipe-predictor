import { analyze } from "../../../lib/score.ts";
import { OPS, whatIf, type Op } from "../../../lib/whatif.ts";
import { limited } from "../../../lib/limit.ts";
export const runtime = "nodejs";
export async function POST(req: Request) {
  if (limited(req, "whatif", 60)) return Response.json({ error: "Too many requests." }, { status: 429 });
  try {
    const { script, op } = await req.json();
    if (typeof script !== "string" || script.length > 20000 || !OPS.includes(op)) throw new Error("Invalid request.");
    const r = whatIf(script, op as Op);
    return Response.json({ ...r, before: analyze(script), after: analyze(r.script) });
  } catch (e) { return Response.json({ error: (e as Error).message }, { status: 400 }); }
}

import { hunterContacts } from "../../../../lib/gtmApi.ts";
import { limited } from "../../../../lib/limit.ts";
export const runtime = "nodejs";
// On-demand only (each call spends a Hunter credit). Results are returned to the browser and not stored or logged. Nothing is ever sent to these people.
export async function POST(req: Request) {
  if (limited(req, "gtm-c", 8)) return Response.json({ error: "Too many requests." }, { status: 429 });
  try {
    const { domain } = await req.json();
    return Response.json({ people: await hunterContacts(String(domain ?? "").trim().toLowerCase()) });
  } catch (e) { return Response.json({ error: (e as Error).message }, { status: 400 }); }
}

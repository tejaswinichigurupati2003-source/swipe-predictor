import { langsearch } from "../../../../lib/gtmApi.ts";
import { limited } from "../../../../lib/limit.ts";
export const runtime = "nodejs";
export async function POST(req: Request) {
  if (limited(req, "gtm-s", 15)) return Response.json({ error: "Too many requests." }, { status: 429 });
  try {
    const { query } = await req.json();
    if (typeof query !== "string" || query.trim().length < 3 || query.length > 160) throw new Error("Enter a search of 3 to 160 characters.");
    return Response.json({ results: await langsearch(query.trim()) });
  } catch (e) { return Response.json({ error: (e as Error).message }, { status: 400 }); }
}

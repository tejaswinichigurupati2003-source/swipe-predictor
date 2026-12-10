import { fetchVideos, parseVideoId } from "../../../lib/youtube.ts";
import { limited } from "../../../lib/limit.ts";
export const runtime = "nodejs";
export async function POST(req: Request) {
  if (limited(req, "yt", 20)) return Response.json({ error: "Too many requests." }, { status: 429 });
  try {
    const { inputs } = await req.json();
    if (!Array.isArray(inputs) || !inputs.length || inputs.length > 25) throw new Error("Send 1 to 25 YouTube URLs or video IDs.");
    const ids: string[] = [], invalid: string[] = [];
    for (const s of inputs) { const id = typeof s === "string" ? parseVideoId(s) : null; id ? ids.push(id) : invalid.push(String(s).slice(0, 60)); }
    if (!ids.length) throw new Error("No valid YouTube video links found.");
    return Response.json({ ...(await fetchVideos(ids)), invalid });
  } catch (e) { return Response.json({ error: (e as Error).message }, { status: 400 }); }
}

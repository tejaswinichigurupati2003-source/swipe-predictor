import { analyzeAll } from "../../../lib/semantic.ts";
import { analyze } from "../../../lib/score.ts";
import { seriesReport } from "../../../lib/series.ts";
import { limited } from "../../../lib/limit.ts";
export const runtime = "nodejs";
export const maxDuration = 60;
// Episodes are analysed with bounded concurrency (3). A failed episode is reported, not fatal.
export async function POST(req: Request) {
  if (limited(req, "series", 8)) return Response.json({ error: "Too many requests." }, { status: 429 });
  try {
    const { episodes, semantic } = await req.json();
    if (!Array.isArray(episodes) || episodes.length < 2 || episodes.length > 8 || episodes.some((e) => typeof e !== "string" || e.length > 20000)) throw new Error("Send 2 to 8 episodes, each under 20,000 characters.");
    const out: (ReturnType<typeof analyze> | null)[] = Array(episodes.length).fill(null);
    const errors: string[] = [];
    let next = 0, info: unknown;
    await Promise.all([0, 1, 2].map(async () => {
      while (next < episodes.length) {
        const i = next++;
        try { const r = await analyzeAll([episodes[i]], !!semantic); out[i] = r.analyses[0]; info ??= r.info; }
        catch (e) { errors.push(`Episode ${i + 1}: ${(e as Error).message}`); }
      }
    }));
    const ok = out.filter(Boolean) as ReturnType<typeof analyze>[];
    if (ok.length < 2) throw new Error("Fewer than 2 episodes could be analysed. " + errors.join(" "));
    const modes = new Set(ok.map((a) => a.mode));
    return Response.json({ report: seriesReport(ok), errors, mixedMethods: modes.size > 1, semantic: info });
  } catch (e) { return Response.json({ error: (e as Error).message }, { status: 400 }); }
}

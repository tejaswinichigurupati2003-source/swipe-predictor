// Public metadata only, via the official YouTube Data API v3. No comments, no commenter data, no Most Replayed (the API does not offer it).
export interface VideoMeta {
  id: string; title: string; channel: string; duration: string; durationSec: number;
  views: number; comments: number | null; language: string | null; publishedAt: string; retrievedAt: string; shortForm: boolean;
}
export const parseVideoId = (s: string): string | null => {
  const t = s.trim();
  if (/^[\w-]{11}$/.test(t)) return t;
  try {
    const u = new URL(t.startsWith("http") ? t : "https://" + t), h = u.hostname.replace(/^www\.|^m\./, "");
    if (h === "youtu.be") return /^[\w-]{11}$/.test(u.pathname.slice(1, 12)) ? u.pathname.slice(1, 12) : null;
    if (h === "youtube.com") {
      const v = u.searchParams.get("v") ?? u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{11})/)?.[1];
      return v && /^[\w-]{11}$/.test(v) ? v : null;
    }
  } catch { /* not a URL */ }
  return null;
};
export const isoToSec = (d: string) => { const m = d.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/); return m ? (+(m[1] || 0)) * 3600 + (+(m[2] || 0)) * 60 + +(m[3] || 0) : 0; };
export const fmtSec = (s: number) => (s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}` : `${Math.floor(s / 60)}`) + `:${String(s % 60).padStart(2, "0")}`;

export async function fetchVideos(ids: string[]): Promise<{ items: VideoMeta[]; missing: string[] }> {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) throw new Error("YOUTUBE_API_KEY is not configured.");
  const uniq = [...new Set(ids)].slice(0, 50);
  const r = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics,contentDetails&id=${uniq.join(",")}`, { headers: { "x-goog-api-key": key }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(r.status === 403 ? "YouTube API refused the request (quota or key restriction)." : `YouTube API error ${r.status}.`);
  const j = await r.json(), now = new Date().toISOString();
  const items: VideoMeta[] = (j.items || []).map((v: any) => {
    const sec = isoToSec(v.contentDetails?.duration || "");
    return { id: v.id, title: String(v.snippet?.title ?? ""), channel: String(v.snippet?.channelTitle ?? ""), duration: fmtSec(sec), durationSec: sec,
      views: Number(v.statistics?.viewCount ?? 0), comments: v.statistics?.commentCount === undefined ? null : Number(v.statistics.commentCount),
      language: v.snippet?.defaultAudioLanguage ?? v.snippet?.defaultLanguage ?? null, publishedAt: String(v.snippet?.publishedAt ?? ""), retrievedAt: now, shortForm: sec <= 60 };
  });
  return { items, missing: uniq.filter((id) => !items.some((i) => i.id === id)) };
}

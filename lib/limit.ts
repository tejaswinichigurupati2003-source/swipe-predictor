// In-memory per-client limiter. shortcut: per-instance only (not shared across serverless instances); use a KV store to enforce globally.
const hits = new Map<string, number[]>();
export function limited(req: Request, bucket: string, max: number, windowMs = 60_000): boolean {
  const k = bucket + ":" + (req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local");
  const now = Date.now(), a = (hits.get(k) ?? []).filter((t) => now - t < windowMs);
  a.push(now); hits.set(k, a);
  if (hits.size > 500) hits.clear();
  return a.length > max;
}

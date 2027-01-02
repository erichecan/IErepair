const buckets = new Map<string, { start: number; count: number }>();
const WINDOW_MS = 60_000;
const MAX_REQUESTS = 60;

export function publicRateLimit(request: Request) {
  const now = Date.now();
  const key = request.headers.get("cf-connecting-ip")?.trim()
    || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip")?.trim()
    || "anonymous";
  const current = buckets.get(key);
  const bucket = !current || now - current.start >= WINDOW_MS ? { start: now, count: 0 } : current;
  bucket.count += 1;
  buckets.set(key, bucket);
  if (buckets.size > 10_000) for (const [candidate, value] of buckets) if (now - value.start >= WINDOW_MS) buckets.delete(candidate);
  if (bucket.count <= MAX_REQUESTS) return null;
  const retryAfter = Math.max(1, Math.ceil((bucket.start + WINDOW_MS - now) / 1000));
  return Response.json({ ok: false, error: { code: "RATE_LIMITED", message: "Too many public catalog requests" } }, { status: 429, headers: { "Retry-After": String(retryAfter), "Cache-Control": "no-store" } });
}

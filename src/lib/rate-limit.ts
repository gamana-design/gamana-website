type Bucket = { count: number; resetAt: number };
type RateLimitGlobal = typeof globalThis & {
  __gamanaRateLimitBuckets?: Map<string, Bucket>;
};

const MAX_BUCKETS = 5_000;
const globalWithBuckets = globalThis as RateLimitGlobal;
const buckets =
  globalWithBuckets.__gamanaRateLimitBuckets ??
  (globalWithBuckets.__gamanaRateLimitBuckets = new Map<string, Bucket>());

export type RateLimitResult =
  | { allowed: true }
  | { allowed: false; retryAfterSeconds: number };

function clientKey(request: Request) {
  // Prefer the address set by the hosting proxy; fall back to the first
  // forwarded address for deployments that only provide X-Forwarded-For.
  const realIp = request.headers.get("x-real-ip")?.trim();
  const forwardedIp = request.headers
    .get("x-forwarded-for")
    ?.split(",", 1)[0]
    ?.trim();
  const address = realIp || forwardedIp || "unknown";
  return address.slice(0, 96);
}

function pruneBuckets(now: number) {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }

  // Bound memory use if requests arrive from many distinct addresses.
  if (buckets.size >= MAX_BUCKETS) {
    const removeCount = Math.ceil(MAX_BUCKETS / 4);
    let removed = 0;
    for (const key of buckets.keys()) {
      buckets.delete(key);
      if (++removed >= removeCount) break;
    }
  }
}

/**
 * Best-effort per-process throttling for public/serverless handlers. It is not
 * a substitute for a shared rate limiter across multiple server instances.
 */
export function consumeRateLimit(
  request: Request,
  scope: string,
  limit: number,
  windowMs: number,
  now = Date.now(),
): RateLimitResult {
  const key = `${scope}:${clientKey(request)}`;
  const bucket = buckets.get(key);

  if (bucket && bucket.resetAt > now) {
    if (bucket.count >= limit) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
      };
    }
    bucket.count += 1;
    return { allowed: true };
  }

  if (buckets.size >= MAX_BUCKETS) pruneBuckets(now);
  buckets.set(key, { count: 1, resetAt: now + windowMs });
  return { allowed: true };
}

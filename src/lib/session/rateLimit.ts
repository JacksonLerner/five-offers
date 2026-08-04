// Coarse in-memory rate limiting keyed by IP. This resets per server
// instance/cold start and doesn't coordinate across multiple serverless
// instances — good enough to blunt casual spam/retry-fishing for v1
// without a database, not a substitute for one at real scale.
type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 30;

export function checkRateLimit(key: string, now: number = Date.now()): boolean {
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  if (bucket.count >= MAX_REQUESTS_PER_WINDOW) return false;
  bucket.count += 1;
  return true;
}

export function _resetRateLimitState(): void {
  buckets.clear();
}

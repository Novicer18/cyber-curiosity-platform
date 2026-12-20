/**
 * Minimal fixed-window rate limiter kept in process memory.
 *
 * It is a first line of defense for the login endpoint; Supabase Auth also
 * applies its own server-side rate limits. On multi-instance deployments each
 * instance keeps its own counters — for a stricter global limit, back this
 * with a shared store (e.g. Redis) or a Vercel WAF rate-limit rule.
 */
type Bucket = { count: number; resetAt: number };

export function createRateLimiter({ limit, windowMs }: { limit: number; windowMs: number }) {
  const buckets = new Map<string, Bucket>();

  return {
    check(key: string, now = Date.now()): { allowed: boolean; retryAfterMs: number } {
      if (buckets.size > 10_000) {
        for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
      }
      const bucket = buckets.get(key);
      if (!bucket || bucket.resetAt <= now) {
        buckets.set(key, { count: 1, resetAt: now + windowMs });
        return { allowed: true, retryAfterMs: 0 };
      }
      bucket.count += 1;
      if (bucket.count > limit) return { allowed: false, retryAfterMs: bucket.resetAt - now };
      return { allowed: true, retryAfterMs: 0 };
    },
    reset(key: string) {
      buckets.delete(key);
    },
  };
}

/** 5 attempts per 15 minutes per IP+email. */
export const loginLimiter = createRateLimiter({ limit: 5, windowMs: 15 * 60 * 1000 });

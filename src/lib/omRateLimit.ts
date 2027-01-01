type Bucket = { count: number; resetAt: number };

const globalForOmLimit = globalThis as unknown as {
  __omRateLimitStore?: Map<string, Bucket>;
};

const store = globalForOmLimit.__omRateLimitStore ?? new Map<string, Bucket>();
if (!globalForOmLimit.__omRateLimitStore) {
  globalForOmLimit.__omRateLimitStore = store;
}

export function getClientIp(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return req.headers.get('x-real-ip')?.trim() || 'unknown';
}

export function checkOmRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; remaining: number; retryAfterSec: number } {
  const now = Date.now();
  if (store.size > 2000) {
    for (const [k, v] of store.entries()) {
      if (v.resetAt <= now) store.delete(k);
    }
  }

  const current = store.get(key);
  if (!current || current.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: maxRequests - 1, retryAfterSec: Math.ceil(windowMs / 1000) };
  }

  if (current.count >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    };
  }

  current.count += 1;
  return {
    allowed: true,
    remaining: maxRequests - current.count,
    retryAfterSec: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
  };
}

export function isRateLimited(key: string, maxFailures: number): boolean {
  const current = store.get(key);
  if (!current) return false;
  if (current.resetAt <= Date.now()) {
    store.delete(key);
    return false;
  }
  return current.count >= maxFailures;
}

export function recordRateFailure(key: string, windowMs: number): void {
  const now = Date.now();
  const current = store.get(key);
  if (!current || current.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
  } else {
    current.count += 1;
  }
}

export function clearRateFailures(key: string): void {
  store.delete(key);
}

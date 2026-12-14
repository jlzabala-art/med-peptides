const rateLimitStore = new Map();
const MAX_BUCKETS = 2000;

/**
 * Extracts client IP from Next.js Request / Node IncomingMessage headers.
 */
export function getClientIp(req) {
  const xff = req?.headers?.get?.('x-forwarded-for') || req?.headers?.['x-forwarded-for'];
  if (xff) {
    return String(xff).split(',')[0].trim() || 'unknown';
  }
  const realIp = req?.headers?.get?.('x-real-ip') || req?.headers?.['x-real-ip'];
  if (realIp) return String(realIp).trim();
  return 'unknown';
}

function pruneExpiredBuckets(now) {
  if (rateLimitStore.size <= MAX_BUCKETS) return;
  for (const [k, entry] of rateLimitStore.entries()) {
    if (entry.resetAt <= now) {
      rateLimitStore.delete(k);
    }
  }
  if (rateLimitStore.size > MAX_BUCKETS) {
    const excess = rateLimitStore.size - MAX_BUCKETS;
    let removed = 0;
    for (const k of rateLimitStore.keys()) {
      rateLimitStore.delete(k);
      removed += 1;
      if (removed >= excess) break;
    }
  }
}

/**
 * Sliding-window in-memory rate limiter for Cloud Run / Next.js API routes.
 */
export function checkRateLimit(key, { limit = 30, windowMs = 60_000 } = {}) {
  const now = Date.now();
  pruneExpiredBuckets(now);

  const safeLimit = Math.max(1, Number(limit) || 30);
  const safeWindow = Math.max(1000, Number(windowMs) || 60_000);
  const existing = rateLimitStore.get(key);

  let entry;
  if (!existing || existing.resetAt <= now) {
    entry = { count: 1, resetAt: now + safeWindow };
    rateLimitStore.set(key, entry);
  } else {
    entry = existing;
    entry.count += 1;
  }

  const allowed = entry.count <= safeLimit;
  const remaining = Math.max(0, safeLimit - entry.count);
  const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));

  return {
    allowed,
    remaining,
    resetAt: entry.resetAt,
    retryAfterSec,
    headers: {
      'X-RateLimit-Limit': String(safeLimit),
      'X-RateLimit-Remaining': String(remaining),
      'X-RateLimit-Reset': String(Math.ceil(entry.resetAt / 1000)),
      ...(!allowed ? { 'Retry-After': String(retryAfterSec) } : {}),
    },
  };
}

export function resetRateLimitStore() {
  rateLimitStore.clear();
}

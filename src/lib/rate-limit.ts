/**
 * Lightweight in-memory sliding-window rate limiter and text sanitizer
 * for high-frequency Reel engagement, comment, report, and upload endpoints.
 */

const buckets = new Map<string, number[]>();

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const cutoff = now - windowMs;
  const timestamps = (buckets.get(key) ?? []).filter((ts) => ts > cutoff);

  if (timestamps.length >= maxRequests) {
    const oldest = timestamps[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    buckets.set(key, timestamps);
    return { allowed: false, retryAfterSec };
  }

  timestamps.push(now);
  buckets.set(key, timestamps);

  // Periodic cleanup to prevent unbounded memory growth
  if (buckets.size > 5000) {
    for (const [k, list] of buckets.entries()) {
      const fresh = list.filter((ts) => ts > cutoff);
      if (fresh.length === 0) buckets.delete(k);
      else buckets.set(k, fresh);
    }
  }

  return { allowed: true, retryAfterSec: 0 };
}

/**
 * Strips HTML tags and normalizes whitespace in user-submitted text.
 */
export function sanitizeText(input: string): string {
  return input
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Extracts normalized lowercase hashtags (#fashion -> fashion) from text or array.
 */
export function normalizeHashtags(raw: string[] | string): string[] {
  const tokens = Array.isArray(raw) ? raw : raw.split(/[\s,]+/);
  const cleaned = tokens
    .map((t) => t.replace(/^#+/, "").toLowerCase().replace(/[^a-z0-9_]/g, ""))
    .filter((t) => t.length >= 2 && t.length <= 32);
  return Array.from(new Set(cleaned)).slice(0, 10);
}

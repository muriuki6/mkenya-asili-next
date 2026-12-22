/**
 * A small sliding-window limiter, kept in memory.
 *
 * It slows down password guessing and form flooding without touching the
 * database. It is per server instance: on a serverless host each warm instance
 * counts separately, so this blunts a script but is not a hard global cap. A
 * shared store (Redis / Upstash) is the upgrade if that is ever needed.
 */
type Bucket = { hits: number[] };
const buckets = new Map<string, Bucket>();
let lastSweep = 0;

export type LimitResult = { ok: true } | { ok: false; retryAfterSec: number };

export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()): LimitResult {
  if (now - lastSweep > 60_000) {
    lastSweep = now;
    buckets.forEach((b, k) => {
      b.hits = b.hits.filter((t) => now - t < 3_600_000);
      if (b.hits.length === 0) buckets.delete(k);
    });
  }
  const b = buckets.get(key) ?? { hits: [] };
  b.hits = b.hits.filter((t) => now - t < windowMs);
  if (b.hits.length >= limit) {
    buckets.set(key, b);
    return { ok: false, retryAfterSec: Math.max(1, Math.ceil((b.hits[0] + windowMs - now) / 1000)) };
  }
  b.hits.push(now);
  buckets.set(key, b);
  return { ok: true };
}

/** Forget a key, e.g. after a successful sign-in. */
export function rateReset(key: string): void {
  buckets.delete(key);
}

/** Count a hit only when it fails: peek without consuming. */
export function rateCheck(key: string, limit: number, windowMs: number, now = Date.now()): LimitResult {
  const b = buckets.get(key);
  const hits = (b?.hits ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= limit) return { ok: false, retryAfterSec: Math.max(1, Math.ceil((hits[0] + windowMs - now) / 1000)) };
  return { ok: true };
}

export function waitText(sec: number): string {
  const m = Math.ceil(sec / 60);
  return m <= 1 ? "a minute" : `${m} minutes`;
}

/** The caller's address as seen by the platform's proxy. Never trusted for anything but throttling. */
export function ipFrom(get: (name: string) => string | null | undefined): string {
  const fwd = (get("x-forwarded-for") ?? "").split(",")[0].trim();
  return fwd || (get("x-real-ip") ?? "").trim() || "unknown";
}

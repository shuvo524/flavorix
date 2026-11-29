/**
 * Lightweight in-memory rate limiting — zero new dependencies.
 *
 * Fixed-window counters keyed by client IP (from x-forwarded-for,
 * which Vercel sets). Applied to auth, checkout and upload routes
 * as a backstop against brute-force and abuse.
 *
 * Honest limitation: the counters live in process memory, so on
 * Vercel each serverless instance enforces its own limit — this
 * blunts abuse but is not one global limit. If abuse ever needs a
 * single global counter, move this to Vercel Firewall or Upstash
 * Redis; the call sites (checkRateLimit) keep the same shape.
 */
import { NextResponse } from "next/server";

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();
/** Sweep expired buckets once the map grows past this size, so a
 *  flood of distinct IPs can't grow memory without bound. */
const SWEEP_THRESHOLD = 5000;

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

/**
 * Check (and consume) one request against a fixed window.
 * `key` should scope the limit, e.g. `auth:post:<ip>`.
 */
export function checkRateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  let bucket = buckets.get(key);
  if (!bucket || now >= bucket.resetAt) {
    bucket = { count: 0, resetAt: now + windowMs };
    buckets.set(key, bucket);
  }
  bucket.count += 1;
  if (bucket.count > limit) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }
  if (buckets.size > SWEEP_THRESHOLD) {
    for (const [k, b] of buckets) if (now >= b.resetAt) buckets.delete(k);
  }
  return { allowed: true, retryAfterSeconds: 0 };
}

/**
 * Best-effort client IP: proxies set x-forwarded-for as
 * "client, proxy1, proxy2" — the first entry is the client.
 * Never trusted for auth, only for rate-limit keys.
 */
export function getClientIp(req: Request): string {
  // Vercel's edge sets x-real-ip to the true client IP — trust it first.
  // Fallback: the LAST X-Forwarded-For entry (proxies append the real IP
  // at the end; the first entries are client-controlled, so trusting them
  // lets an attacker rotate IPs and defeat the rate limit — review
  // 2026-11-21, S-4).
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const entries = forwarded.split(",").map((s) => s.trim()).filter(Boolean);
    if (entries.length > 0) return entries[entries.length - 1];
  }
  return "unknown";
}

/** 429 JSON response with a Retry-After header (seconds). */
export function rateLimitResponse(retryAfterSeconds: number): NextResponse {
  return NextResponse.json(
    { error: "Too many requests. Please try again shortly." },
    { status: 429, headers: { "Retry-After": String(retryAfterSeconds) } },
  );
}

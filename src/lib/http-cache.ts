/**
 * Cache-Control headers for public GET API responses.
 *
 * `s-maxage=60` lets Vercel's Edge Network (and any CDN in front)
 * serve the response from cache for 60s; `stale-while-revalidate`
 * lets it keep serving the stale copy for 2 more minutes while a
 * fresh one loads in the background.
 *
 * Only for responses whose body is fully determined by the URL (no
 * auth, no cookies) — product and category reads. Never use on
 * user-specific endpoints (orders, account, cart).
 */
export function publicCacheHeaders(): Record<string, string> {
  return { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" };
}

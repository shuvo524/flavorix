import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rate-limit";

const handlers = toNextJsHandler(auth);

/**
 * Auth endpoints, rate-limited per IP (in-memory fixed window —
 * see src/lib/rate-limit.ts). POST (sign-in / sign-up) is the
 * brute-force surface, so it gets the tight limit; GET is mostly
 * session polling from useSession, so it gets a generous one.
 */
export async function GET(req: NextRequest) {
  const rl = checkRateLimit(`auth:get:${getClientIp(req)}`, 120, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds);
  return handlers.GET(req);
}

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(`auth:post:${getClientIp(req)}`, 20, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds);
  return handlers.POST(req);
}

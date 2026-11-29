import { NextRequest, NextResponse } from "next/server";
import { getCollection, COLLECTIONS } from "@/lib/db";
import { newsletterSchema } from "@/lib/validations";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/**
 * POST /api/newsletter — subscribe an email to the newsletter.
 * Body: { email }. Upserts into the `subscribers` collection (subscribing
 * twice is a no-op) and always returns { ok: true }.
 */
export async function POST(req: NextRequest) {
  // Rate limit: without it, distinct emails can be subscribed in bulk
  // (review 2026-11-21, S-8). Same standard limit as checkout/upload.
  const rl = checkRateLimit(`newsletter:${getClientIp(req)}`, 10, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds);
  const body: unknown = await req.json().catch(() => null);
  const parsed = newsletterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }
  const email = parsed.data.email.toLowerCase();
  const col = await getCollection(COLLECTIONS.subscribers);
  await col.updateOne(
    { email },
    { $setOnInsert: { email, createdAt: new Date().toISOString() } },
    { upsert: true },
  );
  return NextResponse.json({ ok: true });
}

import { NextRequest, NextResponse } from "next/server";
import { getCollection, COLLECTIONS, toObjectId } from "@/lib/db";
import { getCurrentUser } from "@/lib/require-admin";
import { profileUpdateSchema } from "@/lib/validations";

export const dynamic = "force-dynamic";

/**
 * PATCH /api/account/profile — update the signed-in user's name/phone.
 * Body: { name?, phone? } (at least one; empty phone clears it).
 * User records live in the `users` collection (better-auth is
 * configured with `usePlural: true` — see src/lib/auth.ts).
 */
export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to update your profile." }, { status: 401 });
  }
  const body: unknown = await req.json().catch(() => null);
  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid profile details." },
      { status: 400 },
    );
  }
  const oid = toObjectId(user.id);
  if (!oid) {
    return NextResponse.json({ error: "Invalid user." }, { status: 400 });
  }

  const updates: { name?: string; phone?: string } = {};
  if (parsed.data.name !== undefined) updates.name = parsed.data.name;
  if (parsed.data.phone !== undefined) updates.phone = parsed.data.phone;

  const col = await getCollection(COLLECTIONS.users);
  const result = await col.updateOne(
    { _id: oid },
    { $set: { ...updates, updatedAt: new Date() } },
  );
  if (result.matchedCount === 0) {
    return NextResponse.json({ error: "Account not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true, ...updates });
}

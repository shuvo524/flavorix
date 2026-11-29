import { NextRequest, NextResponse } from "next/server";
import { getCollection, COLLECTIONS, toClient, toObjectId } from "@/lib/db";
import { getCurrentUser, isAdminRequest } from "@/lib/require-admin";
import type { Reservation } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * PATCH /api/reservations/[id] — the customer cancels their own
 * reservation ({ status: "cancelled" }). Admins use the admin route
 * for confirm/reject. A cancelled reservation frees its slot.
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to manage reservations." }, { status: 401 });
  }
  const body: unknown = await req.json().catch(() => null);
  const status =
    body && typeof body === "object" && "status" in body
      ? (body as { status?: unknown }).status
      : undefined;
  if (status !== "cancelled") {
    return NextResponse.json(
      { error: "You can only cancel your own reservation." },
      { status: 400 },
    );
  }
  const oid = toObjectId(id);
  if (!oid) {
    return NextResponse.json({ error: "Reservation not found." }, { status: 404 });
  }
  const col = await getCollection(COLLECTIONS.reservations);
  const doc = await col.findOne({ _id: oid });
  if (!doc) {
    return NextResponse.json({ error: "Reservation not found." }, { status: 404 });
  }
  const isOwner =
    (doc as { userId?: string }).userId === user.id ||
    (await isAdminRequest());
  if (!isOwner) {
    return NextResponse.json({ error: "This is not your reservation." }, { status: 403 });
  }
  if ((doc as { status?: string }).status === "cancelled") {
    return NextResponse.json({ reservation: toClient(doc) as unknown as Reservation });
  }
  const now = new Date().toISOString();
  await col.updateOne(
    { _id: oid },
    { $set: { status: "cancelled", updatedAt: now } },
  );
  const updated = await col.findOne({ _id: oid });
  if (!updated) {
    return NextResponse.json({ error: "Reservation not found." }, { status: 404 });
  }
  return NextResponse.json({ reservation: toClient(updated) as unknown as Reservation });
}

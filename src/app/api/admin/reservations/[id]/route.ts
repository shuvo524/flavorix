import { NextRequest, NextResponse } from "next/server";
import { getCollection, COLLECTIONS, toClient, toObjectId } from "@/lib/db";
import { jsonError, readJsonBody, requireAdminApi } from "../../_helpers";
import { reservationStatusSchema } from "@/lib/validations";
import type { Reservation } from "@/lib/types";

export const dynamic = "force-dynamic";

/** PATCH /api/admin/reservations/[id] — admin confirms, rejects or cancels a reservation. */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const { id } = await params;
  const body = await readJsonBody(req);
  const parsed = reservationStatusSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid status.", 400);
  }
  const oid = toObjectId(id);
  if (!oid) return jsonError("Reservation not found.", 404);
  const col = await getCollection(COLLECTIONS.reservations);
  const doc = await col.findOne({ _id: oid });
  if (!doc) return jsonError("Reservation not found.", 404);
  const now = new Date().toISOString();
  await col.updateOne(
    { _id: oid },
    { $set: { status: parsed.data.status, updatedAt: now } },
  );
  const updated = await col.findOne({ _id: oid });
  if (!updated) return jsonError("Reservation not found.", 404);
  return NextResponse.json({ reservation: toClient(updated) as unknown as Reservation });
}

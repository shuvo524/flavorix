import { NextResponse } from "next/server";
import { getCollection, COLLECTIONS, toObjectId } from "@/lib/db";
import { couponSchema } from "@/lib/admin-validations";
import { serializeCoupon } from "@/app/admin/_lib/serialize";
import { jsonError, readJsonBody, requireAdminApi } from "../../_helpers";

type RawDoc = Record<string, unknown>;
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const oid = toObjectId((await params).id);
  if (!oid) return jsonError("Invalid coupon id.", 400);
  const col = await getCollection(COLLECTIONS.coupons);
  const doc = await col.findOne({ _id: oid });
  if (!doc) return jsonError("Coupon not found.", 404);
  return NextResponse.json({ coupon: serializeCoupon(doc as unknown as RawDoc) });
}

export async function PUT(req: Request, { params }: Ctx) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const oid = toObjectId((await params).id);
  if (!oid) return jsonError("Invalid coupon id.", 400);
  const body = await readJsonBody(req);
  if (!body) return jsonError("Invalid JSON body.", 400);

  const parsed = couponSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed.", issues: parsed.error.issues }, { status: 400 });
  }

  try {
    const col = await getCollection(COLLECTIONS.coupons);
    const code = parsed.data.code.toUpperCase();
    const clash = await col.findOne({ code, _id: { $ne: oid } });
    if (clash) {
      return jsonError(`Another coupon already uses code "${code}".`, 409);
    }
    const updated = await col.findOneAndUpdate(
      { _id: oid },
      { $set: { ...parsed.data, code } },
      { returnDocument: "after" },
    );
    if (!updated) return jsonError("Coupon not found.", 404);
    return NextResponse.json({ coupon: serializeCoupon(updated as unknown as RawDoc) });
  } catch {
    return jsonError("Could not update the coupon.", 500);
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const oid = toObjectId((await params).id);
  if (!oid) return jsonError("Invalid coupon id.", 400);
  try {
    const col = await getCollection(COLLECTIONS.coupons);
    const result = await col.deleteOne({ _id: oid });
    if (result.deletedCount === 0) return jsonError("Coupon not found.", 404);
    return NextResponse.json({ ok: true });
  } catch {
    return jsonError("Could not delete the coupon.", 500);
  }
}

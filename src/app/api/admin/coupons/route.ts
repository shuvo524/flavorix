import { NextResponse } from "next/server";
import { getCollection, COLLECTIONS } from "@/lib/db";
import { couponSchema } from "@/lib/admin-validations";
import { serializeCoupon } from "@/app/admin/_lib/serialize";
import { jsonError, readJsonBody, requireAdminApi } from "../_helpers";

type RawDoc = Record<string, unknown>;

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    const col = await getCollection(COLLECTIONS.coupons);
    const docs = await col.find({}).sort({ code: 1 }).toArray();
    return NextResponse.json({ coupons: (docs as unknown as RawDoc[]).map(serializeCoupon) });
  } catch {
    return jsonError("Could not load coupons.", 500);
  }
}

export async function POST(req: Request) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const body = await readJsonBody(req);
  if (!body) return jsonError("Invalid JSON body.", 400);

  const parsed = couponSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed.", issues: parsed.error.issues }, { status: 400 });
  }

  try {
    const col = await getCollection(COLLECTIONS.coupons);
    const code = parsed.data.code.toUpperCase();
    const existing = await col.findOne({ code });
    if (existing) {
      return jsonError(`A coupon with code "${code}" already exists.`, 409);
    }
    const doc = { ...parsed.data, code };
    const result = await col.insertOne(doc);
    const created = await col.findOne({ _id: result.insertedId });
    return NextResponse.json(
      { coupon: created ? serializeCoupon(created as unknown as RawDoc) : null },
      { status: 201 },
    );
  } catch {
    return jsonError("Could not create the coupon.", 500);
  }
}

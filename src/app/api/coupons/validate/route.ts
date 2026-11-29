import { NextRequest, NextResponse } from "next/server";
import { getCollection, COLLECTIONS, toClient } from "@/lib/db";
import { couponValidateSchema, computeCouponDiscount } from "@/lib/validations";
import { formatPrice } from "@/lib/format";
import type { Coupon } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * POST /api/coupons/validate
 * Body: { code, subtotal }
 * Success: { valid: true, discount, code } — code is the canonical
 *   (uppercased) stored code; discount is in BDT.
 * Failure: { valid: false, message } with HTTP 200 (a bad coupon is a
 *   normal user outcome, not a server error). Malformed bodies get 400.
 * The same checks run again server-side when an order is placed, so a
 * validated coupon cannot be tampered with between validate and order.
 */
export async function POST(req: NextRequest) {
  const body: unknown = await req.json().catch(() => null);
  const parsed = couponValidateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { valid: false, message: "Enter a coupon code." },
      { status: 400 },
    );
  }

  const { code, subtotal } = parsed.data;
  const col = await getCollection(COLLECTIONS.coupons);
  const doc = await col.findOne({ code: code.toUpperCase() });
  if (!doc) {
    return NextResponse.json({ valid: false, message: "Invalid coupon code." });
  }
  const coupon = toClient(doc) as unknown as Coupon;

  if (!coupon.active) {
    return NextResponse.json({ valid: false, message: "This coupon is no longer active." });
  }
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
    return NextResponse.json({ valid: false, message: "This coupon has expired." });
  }
  if (coupon.minOrder !== undefined && subtotal < coupon.minOrder) {
    return NextResponse.json({
      valid: false,
      message: `This coupon needs a minimum order of ${formatPrice(coupon.minOrder)}.`,
    });
  }

  return NextResponse.json({
    valid: true,
    discount: computeCouponDiscount(coupon, subtotal),
    code: coupon.code,
  });
}

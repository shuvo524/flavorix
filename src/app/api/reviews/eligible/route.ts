import { NextRequest, NextResponse } from "next/server";
import { getCollection, COLLECTIONS, toObjectId } from "@/lib/db";
import { getCurrentUser } from "@/lib/require-admin";

export const dynamic = "force-dynamic";

/**
 * GET /api/reviews/eligible?productId=<id or slug>
 * Tells the food detail page whether the signed-in customer may write
 * a review for this food (delivered order containing it, no review
 * written yet). Never reveals other customers' order data.
 */
export async function GET(req: NextRequest) {
  const productId = req.nextUrl.searchParams.get("productId") ?? "";
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ signedIn: false, eligible: false, hasReviewed: false });
  }
  if (!productId) {
    return NextResponse.json({ signedIn: true, eligible: false, hasReviewed: false });
  }

  const productsCol = await getCollection(COLLECTIONS.products);
  const oid = toObjectId(productId);
  let resolvedId: string | null = null;
  if (oid) {
    const doc = await productsCol.findOne({ _id: oid }, { projection: { _id: 1 } });
    if (doc) resolvedId = doc._id.toHexString();
  }
  if (!resolvedId) {
    const bySlug = await productsCol.findOne({ slug: productId }, { projection: { _id: 1 } });
    resolvedId = bySlug ? bySlug._id.toHexString() : null;
  }
  if (!resolvedId) {
    return NextResponse.json({ signedIn: true, eligible: false, hasReviewed: false });
  }

  const reviewsCol = await getCollection(COLLECTIONS.reviews);
  const existing = await reviewsCol.findOne({ productId: resolvedId, userId: user.id });
  if (existing) {
    return NextResponse.json({ signedIn: true, eligible: false, hasReviewed: true });
  }
  const ordersCol = await getCollection(COLLECTIONS.orders);
  const delivered = await ordersCol.findOne({
    userId: user.id,
    status: "delivered",
    "items.productId": resolvedId,
  });
  return NextResponse.json({
    signedIn: true,
    eligible: Boolean(delivered),
    hasReviewed: false,
  });
}

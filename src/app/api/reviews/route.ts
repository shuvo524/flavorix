import { NextRequest, NextResponse } from "next/server";
import { getCollection, COLLECTIONS, toClient, toObjectId } from "@/lib/db";
import { getCurrentUser } from "@/lib/require-admin";
import { reviewSchema } from "@/lib/validations";
import type { Review } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * GET /api/reviews?productId=<id or slug> — public list of reviews for
 * one food, newest first.
 */
export async function GET(req: NextRequest) {
  const productId = req.nextUrl.searchParams.get("productId") ?? "";
  if (!productId) {
    return NextResponse.json({ error: "productId is required." }, { status: 400 });
  }
  const resolvedId = await resolveProductId(productId);
  if (!resolvedId) {
    return NextResponse.json({ reviews: [] });
  }
  const col = await getCollection(COLLECTIONS.reviews);
  const docs = await col
    .find({ productId: resolvedId })
    .sort({ createdAt: -1 })
    .limit(50)
    .toArray();
  return NextResponse.json({
    reviews: docs.map((d) => toClient(d) as unknown as Review),
  });
}

/**
 * POST /api/reviews — write a review. Signed-in only, and only for a
 * food in one of the customer's DELIVERED orders (verified purchase).
 * One review per customer per food.
 */
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to write a review." }, { status: 401 });
  }
  const body: unknown = await req.json().catch(() => null);
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid review." },
      { status: 400 },
    );
  }
  const { productId, rating, text } = parsed.data;
  const resolvedId = await resolveProductId(productId);
  if (!resolvedId) {
    return NextResponse.json({ error: "Food not found." }, { status: 404 });
  }

  // Verified purchase: a delivered order of this user containing it.
  const ordersCol = await getCollection(COLLECTIONS.orders);
  const delivered = await ordersCol.findOne({
    userId: user.id,
    status: "delivered",
    "items.productId": resolvedId,
  });
  if (!delivered) {
    return NextResponse.json(
      { error: "You can only review food you have ordered and received." },
      { status: 403 },
    );
  }

  const reviewsCol = await getCollection(COLLECTIONS.reviews);
  const existing = await reviewsCol.findOne({ productId: resolvedId, userId: user.id });
  if (existing) {
    return NextResponse.json(
      { error: "You have already reviewed this food." },
      { status: 409 },
    );
  }

  const now = new Date().toISOString();
  const reviewDoc = {
    productId: resolvedId,
    userId: user.id,
    customerName: user.name ?? "Flavorix customer",
    rating,
    text,
    verifiedPurchase: true,
    createdAt: now,
  };
  const result = await reviewsCol.insertOne(reviewDoc);

  // Recompute the food's aggregate rating from all its reviews.
  const all = await reviewsCol.find({ productId: resolvedId }).toArray();
  const avg = all.reduce((n, r) => n + (r as unknown as { rating: number }).rating, 0) / all.length;
  const productsCol = await getCollection(COLLECTIONS.products);
  const oid = toObjectId(resolvedId);
  if (oid) {
    await productsCol.updateOne(
      { _id: oid },
      { $set: { rating: Math.round(avg * 10) / 10, reviewCount: all.length } },
    );
  }

  return NextResponse.json(
    {
      review: {
        id: result.insertedId.toHexString(),
        productId: resolvedId,
        userId: user.id,
        customerName: user.name ?? "Flavorix customer",
        rating,
        text,
        verifiedPurchase: true,
        createdAt: now,
      } as Review,
    },
    { status: 201 },
  );
}

/** Accept either a Mongo id or a slug; returns the product's id string. */
async function resolveProductId(input: string): Promise<string | null> {
  const oid = toObjectId(input);
  const col = await getCollection(COLLECTIONS.products);
  if (oid) {
    const doc = await col.findOne({ _id: oid }, { projection: { _id: 1 } });
    if (doc) return doc._id.toHexString();
  }
  const bySlug = await col.findOne({ slug: input }, { projection: { _id: 1 } });
  return bySlug ? bySlug._id.toHexString() : null;
}

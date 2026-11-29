import { NextResponse } from "next/server";
import { getCategories } from "@/lib/queries";
import { getCollection, COLLECTIONS } from "@/lib/db";
import { publicCacheHeaders } from "@/lib/http-cache";

export const dynamic = "force-dynamic";

/** GET /api/categories — all categories with productCount computed. */
export async function GET() {
  const [categories, counts] = await Promise.all([
    getCategories(),
    getCollection(COLLECTIONS.products).then((col) =>
      col.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }]).toArray(),
    ),
  ]);
  const countBySlug = new Map<string, number>(
    counts.map((c) => [c._id as string, c.count as number]),
  );
  return NextResponse.json(
    categories.map((c) => ({ ...c, productCount: countBySlug.get(c.slug) ?? 0 })),
    { headers: publicCacheHeaders() },
  );
}

import { NextRequest, NextResponse } from "next/server";
import { getCollection, COLLECTIONS, toObjectId } from "@/lib/db";
import { jsonError, requireAdminApi } from "../../_helpers";

export const dynamic = "force-dynamic";

/** DELETE /api/admin/reviews/[id] — admin removes a review, then the
 *  food's aggregate rating is recomputed from its remaining reviews. */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const { id } = await params;
  const oid = toObjectId(id);
  if (!oid) return jsonError("Review not found.", 404);
  const col = await getCollection(COLLECTIONS.reviews);
  const doc = await col.findOne({ _id: oid });
  if (!doc) return jsonError("Review not found.", 404);
  const productId = (doc as { productId?: string }).productId;
  await col.deleteOne({ _id: oid });

  if (productId) {
    const remaining = await col.find({ productId }).toArray();
    const productsCol = await getCollection(COLLECTIONS.products);
    const productOid = toObjectId(productId);
    if (productOid) {
      if (remaining.length === 0) {
        await productsCol.updateOne(
          { _id: productOid },
          { $set: { rating: 0, reviewCount: 0 } },
        );
      } else {
        const avg =
          remaining.reduce((n, r) => n + (r as unknown as { rating: number }).rating, 0) /
          remaining.length;
        await productsCol.updateOne(
          { _id: productOid },
          { $set: { rating: Math.round(avg * 10) / 10, reviewCount: remaining.length } },
        );
      }
    }
  }
  return NextResponse.json({ deleted: true });
}

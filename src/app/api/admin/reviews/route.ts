import { NextResponse } from "next/server";
import { getCollection, COLLECTIONS, toClient } from "@/lib/db";
import { jsonError, paginationParams, requireAdminApi } from "../_helpers";
import type { Review } from "@/lib/types";

export const dynamic = "force-dynamic";

/** GET /api/admin/reviews — admin list of all reviews, newest first. */
export async function GET(req: Request) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const searchParams = new URL(req.url).searchParams;
  const { page, pageSize } = paginationParams(searchParams, 20, 100);
  try {
    const col = await getCollection(COLLECTIONS.reviews);
    const [docs, total] = await Promise.all([
      col
        .find({})
        .sort({ createdAt: -1 })
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .toArray(),
      col.countDocuments({}),
    ]);
    return NextResponse.json({
      reviews: docs.map((d) => toClient(d) as unknown as Review),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  } catch {
    return jsonError("Could not load reviews.", 500);
  }
}

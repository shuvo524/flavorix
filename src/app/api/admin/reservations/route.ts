import { NextResponse } from "next/server";
import { getCollection, COLLECTIONS, toClient } from "@/lib/db";
import { jsonError, paginationParams, requireAdminApi } from "../_helpers";
import type { Reservation } from "@/lib/types";

export const dynamic = "force-dynamic";

/** GET /api/admin/reservations — admin list, newest first. Filters: ?status=pending|confirmed|rejected|cancelled, ?date=YYYY-MM-DD, ?q=name/phone. */
export async function GET(req: Request) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const searchParams = new URL(req.url).searchParams;
  const status = (searchParams.get("status") ?? "").trim();
  const date = (searchParams.get("date") ?? "").trim();
  const q = (searchParams.get("q") ?? "").trim();
  const { page, pageSize } = paginationParams(searchParams, 20, 100);

  const query: Record<string, unknown> = {};
  if (status && status !== "all") query.status = status;
  if (date) query.date = date;
  if (q) {
    const safe = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    query.$or = [
      { customerName: { $regex: safe, $options: "i" } },
      { phone: { $regex: safe, $options: "i" } },
    ];
  }

  try {
    const col = await getCollection(COLLECTIONS.reservations);
    const [docs, total] = await Promise.all([
      col
        .find(query)
        .sort({ date: -1, time: 1, createdAt: -1 })
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .toArray(),
      col.countDocuments(query),
    ]);
    return NextResponse.json({
      reservations: docs.map((d) => toClient(d) as unknown as Reservation),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  } catch {
    return jsonError("Could not load reservations.", 500);
  }
}

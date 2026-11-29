import { NextRequest, NextResponse } from "next/server";
import { getCollection, COLLECTIONS, toClient, toObjectId } from "@/lib/db";
import { getCurrentUser } from "@/lib/require-admin";
import type { Order } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * GET /api/orders/[id] — single order, owner or admin only.
 * 401 when not signed in, 404 when the order does not exist,
 * 403 when it belongs to someone else.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to view this order." }, { status: 401 });
  }
  const oid = toObjectId(id);
  if (!oid) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }
  const col = await getCollection(COLLECTIONS.orders);
  const doc = await col.findOne({ _id: oid });
  if (!doc) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }
  const order = toClient(doc) as unknown as Order;
  const isAdmin = (user as { role?: string }).role === "admin";
  if (order.userId !== user.id && !isAdmin) {
    return NextResponse.json({ error: "This order does not belong to you." }, { status: 403 });
  }
  return NextResponse.json(order);
}

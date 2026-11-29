import { NextRequest, NextResponse } from "next/server";
import { getCollection, COLLECTIONS, toClient, toObjectId } from "@/lib/db";
import { getCurrentUser } from "@/lib/require-admin";
import { CANCELLABLE_STATUSES, ORDER_STATUS_LABELS } from "@/lib/orders";
import type { Order } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * POST /api/orders/[id]/cancel — cancel an order (owner or admin only).
 * Only orders in `pending` or `confirmed` status can be cancelled
 * (CANCELLABLE_STATUSES). Stock is restored for every item. Returns the
 * updated order.
 */
export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to cancel this order." }, { status: 401 });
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
  if (!(CANCELLABLE_STATUSES as readonly string[]).includes(order.status)) {
    return NextResponse.json(
      {
        error: `This order can no longer be cancelled — it is already ${ORDER_STATUS_LABELS[order.status] ?? order.status}.`,
      },
      { status: 400 },
    );
  }

  // Restore stock (product total + the matching variant, when tracked).
  const productsCol = await getCollection(COLLECTIONS.products);
  for (const item of order.items) {
    const productOid = toObjectId(item.productId);
    if (!productOid) continue;
    await productsCol.updateOne({ _id: productOid }, { $inc: { stock: item.quantity } });
    await productsCol.updateOne(
      { _id: productOid, "variants.size": item.size, "variants.color": item.color },
      { $inc: { "variants.$.stock": item.quantity } },
    );
  }

  const now = new Date().toISOString();
  await col.updateOne(
    { _id: oid },
    {
      $set: { status: "cancelled", updatedAt: now },
      $push: { statusHistory: { status: "cancelled", at: now } },
    },
  );
  const updated = await col.findOne({ _id: oid });
  if (!updated) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }
  return NextResponse.json(toClient(updated) as unknown as Order);
}

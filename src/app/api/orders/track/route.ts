import { NextRequest, NextResponse } from "next/server";
import { getCollection, COLLECTIONS, toClient } from "@/lib/db";
import type { Order } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Compare phone numbers by their last 10 digits, so +880 / 880 / 0
 *  prefixes and spaces/dashes all match the stored number. */
function phoneKey(phone: string): string {
  return phone.replace(/\D/g, "").slice(-10);
}

/**
 * GET /api/orders/track?orderNumber=VL-...&phone=01XXXXXXXXX
 * Guest order tracking — no sign-in needed, but BOTH the order number
 * and the phone number from the shipping address must match. Returns a
 * limited summary (no full address, email or payment details):
 * { orderNumber, status, statusHistory, total, createdAt, items: [{ name,
 *   image, size, spiceLevel, extras, quantity, price }] }.
 * A wrong phone returns the same 404 as an unknown order number, so the
 * endpoint cannot be used to probe for orders.
 */
export async function GET(req: NextRequest) {
  const orderNumber = req.nextUrl.searchParams.get("orderNumber")?.trim();
  const phone = req.nextUrl.searchParams.get("phone")?.trim();
  if (!orderNumber || !phone) {
    return NextResponse.json(
      { error: "orderNumber and phone are required." },
      { status: 400 },
    );
  }

  const col = await getCollection(COLLECTIONS.orders);
  const doc = await col.findOne({ orderNumber });
  if (!doc) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }
  const order = toClient(doc) as unknown as Order;
  if (phoneKey(order.shipping.phone) !== phoneKey(phone)) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  return NextResponse.json({
    orderNumber: order.orderNumber,
    status: order.status,
    statusHistory: order.statusHistory,
    total: order.total,
    createdAt: order.createdAt,
    items: order.items.map((i) => ({
      name: i.name,
      image: i.image,
      size: i.size,
      ...(i.spiceLevel ? { spiceLevel: i.spiceLevel } : {}),
      extras: i.extras ?? [],
      quantity: i.quantity,
      price: i.price,
    })),
  });
}

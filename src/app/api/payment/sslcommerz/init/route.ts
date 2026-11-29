/**
 * POST /api/payment/sslcommerz/init — start an online card payment.
 *
 * Body: { orderId } — the order's Mongo id (or orderNumber).
 * Returns 503 with a friendly message when SSLCommerz is not
 * configured, so the checkout can fall back to COD / bKash / Nagad.
 *
 * Note: this route is intentionally not admin-gated — the customer
 * starts their own payment. The order id is unguessable enough for
 * this purpose, and starting a payment only creates a gateway session
 * for that order; money can never move without the gateway callback
 * validation in the success/IPN routes.
 */
import { NextResponse } from "next/server";
import { getCollection, COLLECTIONS, toObjectId } from "@/lib/db";
import { initPayment, isSslcommerzConfigured } from "@/lib/sslcommerz";
import { jsonError, readJsonBody } from "../../../admin/_helpers";

type RawDoc = Record<string, unknown>;

export async function POST(req: Request) {
  const body = await readJsonBody(req);
  const orderId = typeof body?.orderId === "string" ? body.orderId : "";
  if (!orderId) return jsonError("orderId is required.", 400);

  if (!isSslcommerzConfigured()) {
    return NextResponse.json(
      {
        error:
          "Online card payment is not configured yet. Please pay with Cash on Delivery, bKash or Nagad.",
      },
      { status: 503 },
    );
  }

  try {
    const col = await getCollection(COLLECTIONS.orders);
    const oid = toObjectId(orderId);
    const doc = (await col.findOne(
      oid ? { _id: oid } : { orderNumber: orderId },
    )) as unknown as RawDoc | null;
    if (!doc) return jsonError("Order not found.", 404);
    if (doc.status === "cancelled") return jsonError("This order was cancelled.", 400);
    if (doc.paymentStatus === "paid") return jsonError("This order is already paid.", 400);

    const shipping = (doc.shipping ?? {}) as Record<string, unknown>;
    const items = Array.isArray(doc.items) ? doc.items : [];
    const firstItem = (items[0] ?? {}) as Record<string, unknown>;
    const total = typeof doc.total === "number" ? doc.total : 0;
    if (total <= 0) return jsonError("This order has no payable amount.", 400);

    const result = await initPayment({
      orderNumber: String(doc.orderNumber),
      total,
      itemCount: items.length,
      productName:
        items.length > 1
          ? `${String(firstItem.name ?? "Fashion item")} + ${items.length - 1} more`
          : String(firstItem.name ?? "Fashion item"),
      customer: {
        name: String(shipping.fullName ?? "Customer"),
        email: String(shipping.email ?? ""),
        phone: String(shipping.phone ?? ""),
        address: String(shipping.address ?? ""),
        city: String(shipping.district ?? "Dhaka"),
        postcode: typeof shipping.postalCode === "string" ? shipping.postalCode : "",
      },
    });

    if (!result.ok) return jsonError(result.error, 502);
    return NextResponse.json({ gatewayUrl: result.gatewayUrl });
  } catch {
    return jsonError("Could not start the payment.", 500);
  }
}

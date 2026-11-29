import { NextRequest, NextResponse } from "next/server";
import { getCollection, COLLECTIONS, toClient, toObjectId } from "@/lib/db";
import { getCurrentUser } from "@/lib/require-admin";
import { createOrderSchema, computeCouponDiscount } from "@/lib/validations";
import { deliveryChargeFor, generateOrderNumber } from "@/lib/orders";
import { nextSequence } from "@/lib/counters";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rate-limit";
import { formatPrice } from "@/lib/format";
import type { Coupon, Order, OrderItem, Product, ProductVariant } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * GET /api/orders — the signed-in user's own orders, newest first.
 * 401 when not signed in. Guests cannot list orders here; they use
 * GET /api/orders/track?orderNumber=...&phone=... instead.
 */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to view your orders." }, { status: 401 });
  }
  const col = await getCollection(COLLECTIONS.orders);
  const docs = await col.find({ userId: user.id }).sort({ createdAt: -1 }).toArray();
  return NextResponse.json({ orders: docs.map((d) => toClient(d) as unknown as Order) });
}

/**
 * POST /api/orders — create an order (guest checkout allowed).
 * Body: checkoutSchema fields + items: [{ productId, size, color, quantity }].
 * The server re-validates every item's price and stock from the database,
 * re-validates the coupon, computes subtotal/delivery/discount/total, and
 * decrements stock. Client-supplied prices or totals are never used.
 *
 * Success (COD/bKash/Nagad): 201 { needsPayment: false, orderId,
 *   orderNumber, order }.
 * Success (card): 201 { needsPayment: true, orderId, orderNumber } — the
 *   client then calls POST /api/payment/sslcommerz/init { orderId } and
 *   redirects to the returned gateway URL. paymentStatus stays "pending"
 *   until the gateway confirms payment.
 * Validation/stock failures: 400 { error } — no order is created and no
 * stock is decremented.
 */
export async function POST(req: NextRequest) {
  // Checkout is the abuse-sensitive write path: 10 orders/minute/IP.
  const rl = checkRateLimit(`checkout:${getClientIp(req)}`, 10, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds);

  const body: unknown = await req.json().catch(() => null);
  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid order details." },
      { status: 400 },
    );
  }
  const data = parsed.data;
  const user = await getCurrentUser();

  const productsCol = await getCollection(COLLECTIONS.products);
  const orderItems: OrderItem[] = [];
  const stockDecrements: { oid: NonNullable<ReturnType<typeof toObjectId>>; variant?: ProductVariant; quantity: number }[] = [];
  let subtotal = 0;

  for (const item of data.items) {
    const oid = toObjectId(item.productId);
    const doc = oid ? await productsCol.findOne({ _id: oid }) : null;
    if (!doc) {
      return NextResponse.json(
        { error: "One of the products in your cart is no longer available." },
        { status: 400 },
      );
    }
    const product = toClient(doc) as unknown as Product;
    if (!product.sizes.includes(item.size) || !product.colors.includes(item.color)) {
      return NextResponse.json(
        { error: `${product.name}: the selected size or colour is no longer available.` },
        { status: 400 },
      );
    }
    let stock = product.stock;
    let variant: ProductVariant | undefined;
    if (product.variants && product.variants.length > 0) {
      variant = product.variants.find((v) => v.size === item.size && v.color === item.color);
      stock = variant ? variant.stock : 0;
    }
    if (stock < item.quantity) {
      return NextResponse.json(
        {
          error:
            stock <= 0
              ? `${product.name} is out of stock.`
              : `Only ${stock} left of ${product.name}.`,
        },
        { status: 400 },
      );
    }

    subtotal += product.price * item.quantity;
    orderItems.push({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.images[0] ?? "",
      price: product.price,
      size: item.size,
      color: item.color,
      quantity: item.quantity,
    });
    // `oid` is non-null here (doc was found via it).
    stockDecrements.push({ oid: oid as NonNullable<typeof oid>, variant, quantity: item.quantity });
  }

  // Coupon — validated again server-side, never trusted from the client.
  let discount = 0;
  let couponCode: string | undefined;
  const couponInput = data.couponCode?.trim();
  if (couponInput) {
    const couponsCol = await getCollection(COLLECTIONS.coupons);
    const couponDoc = await couponsCol.findOne({ code: couponInput.toUpperCase() });
    const coupon = couponDoc ? (toClient(couponDoc) as unknown as Coupon) : null;
    if (!coupon || !coupon.active) {
      return NextResponse.json({ error: "Invalid coupon code." }, { status: 400 });
    }
    if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
      return NextResponse.json({ error: "This coupon has expired." }, { status: 400 });
    }
    if (coupon.minOrder !== undefined && subtotal < coupon.minOrder) {
      return NextResponse.json(
        { error: `This coupon needs a minimum order of ${formatPrice(coupon.minOrder)}.` },
        { status: 400 },
      );
    }
    discount = computeCouponDiscount(coupon, subtotal);
    couponCode = coupon.code;
  }

  const deliveryCharge = deliveryChargeFor(data.deliveryZone, subtotal);
  const total = subtotal - discount + deliveryCharge;

  const ordersCol = await getCollection(COLLECTIONS.orders);
  // Sequence for the human-readable order number — allocated from an
  // atomic counter (src/lib/counters.ts) so concurrent checkouts can
  // never share a number. (The old countDocuments()+1 raced under
  // load.) The unique index on orderNumber is the backstop.
  let orderNumber = generateOrderNumber(await nextSequence("order"));
  const now = new Date().toISOString();

  const orderDoc = {
    orderNumber,
    ...(user ? { userId: user.id } : {}),
    items: orderItems,
    shipping: {
      fullName: data.fullName,
      phone: data.phone,
      email: data.email,
      district: data.district,
      area: data.area,
      address: data.address,
      ...(data.postalCode?.trim() ? { postalCode: data.postalCode.trim() } : {}),
    },
    deliveryZone: data.deliveryZone,
    deliveryCharge,
    subtotal,
    discount,
    ...(couponCode ? { couponCode } : {}),
    total,
    paymentMethod: data.paymentMethod,
    paymentStatus: "pending",
    ...(data.transactionId?.trim() ? { transactionId: data.transactionId.trim() } : {}),
    status: "pending",
    statusHistory: [{ status: "pending", at: now }],
    createdAt: now,
    updatedAt: now,
  };

  // Duplicate-key retry: near-impossible with the atomic counter, but
  // if the counter was ever mis-seeded (e.g. indexes never ran on an
  // old database), retry once with a fresh sequence instead of 500ing
  // a paying customer.
  let result;
  try {
    result = await ordersCol.insertOne(orderDoc);
  } catch (err) {
    if ((err as { code?: number })?.code === 11000) {
      orderNumber = generateOrderNumber(await nextSequence("order"));
      orderDoc.orderNumber = orderNumber;
      result = await ordersCol.insertOne(orderDoc);
    } else {
      throw err;
    }
  }

  // Decrement stock only after the order is safely stored. Each decrement
  // is conditional on enough stock remaining (review 2026-11-21, S-2):
  // two simultaneous checkouts for the last item can both pass the
  // earlier stock check, so the decrement itself must be the atomic
  // guard. If any decrement fails, the order is voided and the stock
  // already taken by this order is restored.
  const applied: typeof stockDecrements = [];
  let stockFailed = false;
  for (const dec of stockDecrements) {
    const top = await productsCol.updateOne(
      { _id: dec.oid, stock: { $gte: dec.quantity } },
      { $inc: { stock: -dec.quantity } },
    );
    if (top.modifiedCount === 0) {
      stockFailed = true;
      break;
    }
    if (dec.variant) {
      const v = await productsCol.updateOne(
        {
          _id: dec.oid,
          variants: {
            $elemMatch: {
              size: dec.variant.size,
              color: dec.variant.color,
              stock: { $gte: dec.quantity },
            },
          },
        },
        { $inc: { "variants.$.stock": -dec.quantity } },
      );
      if (v.modifiedCount === 0) {
        // Variant ran out between the check and now — undo the top-level
        // decrement for this item, then fail the order below.
        await productsCol.updateOne({ _id: dec.oid }, { $inc: { stock: dec.quantity } });
        stockFailed = true;
        break;
      }
    }
    applied.push(dec);
  }
  if (stockFailed) {
    for (const dec of applied) {
      await productsCol.updateOne({ _id: dec.oid }, { $inc: { stock: dec.quantity } });
      if (dec.variant) {
        await productsCol.updateOne(
          { _id: dec.oid, "variants.size": dec.variant.size, "variants.color": dec.variant.color },
          { $inc: { "variants.$.stock": dec.quantity } },
        );
      }
    }
    await ordersCol.deleteOne({ _id: result.insertedId });
    return NextResponse.json(
      { error: "Sorry — one of the items in your order just sold out. Please review your cart and try again." },
      { status: 400 },
    );
  }

  const orderId = result.insertedId.toHexString();

  if (data.paymentMethod === "card") {
    return NextResponse.json({ needsPayment: true, orderId, orderNumber }, { status: 201 });
  }
  const order = { ...orderDoc, id: orderId } as unknown as Order;
  return NextResponse.json({ needsPayment: false, orderId, orderNumber, order }, { status: 201 });
}

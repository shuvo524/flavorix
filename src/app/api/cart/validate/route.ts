import { NextRequest, NextResponse } from "next/server";
import { getCollection, COLLECTIONS, toClient, toObjectId } from "@/lib/db";
import { cartValidateSchema } from "@/lib/validations";
import type { Product } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * POST /api/cart/validate
 * Body: { items: [{ productId, size, color, quantity }] }
 * Prices and stock ALWAYS come from the database, never from the client.
 * Response: { valid, items: [{ productId, slug, name, image, size, color,
 *   price, compareAtPrice, stock, available, requestedQty }], subtotal,
 *   issues: string[] }
 * `subtotal` covers only the available items at their requested quantity.
 * `valid` is false when any item is missing, out of stock, short on stock,
 * or has a size/colour that no longer exists.
 */
export async function POST(req: NextRequest) {
  const body: unknown = await req.json().catch(() => null);
  const parsed = cartValidateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid cart", issues: parsed.error.issues.map((i) => i.message) },
      { status: 400 },
    );
  }

  const col = await getCollection(COLLECTIONS.products);
  const items: {
    productId: string;
    slug: string;
    name: string;
    image: string;
    size: string;
    color: string;
    price: number;
    compareAtPrice?: number;
    stock: number;
    available: boolean;
    requestedQty: number;
  }[] = [];
  const issues: string[] = [];
  let subtotal = 0;

  for (const item of parsed.data.items) {
    const oid = toObjectId(item.productId);
    const doc = oid ? await col.findOne({ _id: oid }) : null;
    if (!doc) {
      issues.push("One of the products in your cart is no longer available.");
      items.push({
        productId: item.productId,
        slug: "",
        name: "",
        image: "",
        size: item.size,
        color: item.color,
        price: 0,
        stock: 0,
        available: false,
        requestedQty: item.quantity,
      });
      continue;
    }
    const product = toClient(doc) as unknown as Product;

    const sizeOk = product.sizes.includes(item.size);
    const colorOk = product.colors.includes(item.color);
    // Variant-level stock wins when the product tracks it.
    let stock = product.stock;
    if (product.variants && product.variants.length > 0) {
      const variant = product.variants.find(
        (v) => v.size === item.size && v.color === item.color,
      );
      stock = variant ? variant.stock : 0;
    }

    const available = sizeOk && colorOk && stock >= item.quantity;
    if (!sizeOk || !colorOk) {
      issues.push(`${product.name}: the selected size or colour is no longer available.`);
    } else if (stock <= 0) {
      issues.push(`${product.name} is out of stock.`);
    } else if (stock < item.quantity) {
      issues.push(`Only ${stock} left of ${product.name}.`);
    }
    if (available) subtotal += product.price * item.quantity;

    items.push({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.images[0] ?? "",
      size: item.size,
      color: item.color,
      price: product.price,
      compareAtPrice: product.compareAtPrice,
      stock,
      available,
      requestedQty: item.quantity,
    });
  }

  return NextResponse.json({ valid: issues.length === 0, items, subtotal, issues });
}

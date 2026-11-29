import { NextRequest, NextResponse } from "next/server";
import { getCollection, COLLECTIONS, toClient, toObjectId } from "@/lib/db";
import { cartValidateSchema } from "@/lib/validations";
import { isSpiceLevelValid, resolveExtras, unitPrice } from "@/lib/food-pricing";
import type { FoodExtra, Product, SpiceLevel } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * POST /api/cart/validate
 * Body: { items: [{ productId, size (portion), spiceLevel?, extras? (ids), quantity }] }
 * Prices, portion deltas and extra prices ALWAYS come from the database,
 * never from the client.
 * Response: { valid, items: [{ productId, slug, name, image, size,
 *   spiceLevel, extras, price, compareAtPrice, stock, available,
 *   requestedQty }], subtotal, issues: string[] }
 * `subtotal` covers only the available items at their requested quantity.
 * `valid` is false when any item is missing, out of stock, short on stock,
 * or has a portion / spice level / extra that no longer exists.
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
    spiceLevel?: SpiceLevel;
    extras: FoodExtra[];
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
      issues.push("One of the foods in your cart is no longer available.");
      items.push({
        productId: item.productId,
        slug: "",
        name: "",
        image: "",
        size: item.size,
        spiceLevel: item.spiceLevel,
        extras: [],
        price: 0,
        stock: 0,
        available: false,
        requestedQty: item.quantity,
      });
      continue;
    }
    const product = toClient(doc) as unknown as Product;

    const portionOk = product.sizes.includes(item.size);
    const spiceOk = isSpiceLevelValid(product, item.spiceLevel);
    const extras = resolveExtras(product, item.extras);
    const price = extras ? unitPrice(product, item.size, extras) : 0;
    const stock = product.stock;

    const available = portionOk && spiceOk && extras !== null && stock >= item.quantity;
    if (!portionOk) {
      issues.push(`${product.name}: the selected portion is no longer available.`);
    } else if (!spiceOk) {
      issues.push(`${product.name}: the selected spice level is no longer available.`);
    } else if (extras === null) {
      issues.push(`${product.name}: one of the selected extras is no longer available.`);
    } else if (stock <= 0) {
      issues.push(`${product.name} is out of stock.`);
    } else if (stock < item.quantity) {
      issues.push(`Only ${stock} left of ${product.name}.`);
    }
    if (available && extras) subtotal += price * item.quantity;

    items.push({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.images[0] ?? "",
      size: item.size,
      spiceLevel: item.spiceLevel,
      extras: extras ?? [],
      price,
      compareAtPrice: product.compareAtPrice,
      stock,
      available,
      requestedQty: item.quantity,
    });
  }

  return NextResponse.json({ valid: issues.length === 0, items, subtotal, issues });
}

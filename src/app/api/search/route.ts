import { NextRequest, NextResponse } from "next/server";
import { searchProducts } from "@/lib/queries";

export const dynamic = "force-dynamic";

/**
 * GET /api/search?q= — autocomplete suggestions, up to 8 products.
 * Returns { products: [{ id, slug, name, price, image, category }] }.
 * Empty query returns an empty list (no error).
 */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (!q) {
    return NextResponse.json({ products: [] });
  }
  try {
    const products = await searchProducts(q, 8);
    return NextResponse.json({
      products: products.map((p) => ({
        id: p.id,
        slug: p.slug,
        name: p.name,
        price: p.price,
        image: p.images[0] ?? "",
        category: p.category,
      })),
    });
  } catch {
    // A bad query must never 500 the endpoint (review 2026-11-21, S-1).
    return NextResponse.json(
      { error: "That search could not be run. Try a different search." },
      { status: 400 },
    );
  }
}

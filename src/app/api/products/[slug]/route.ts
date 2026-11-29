import { NextRequest, NextResponse } from "next/server";
import { getProductBySlug } from "@/lib/queries";
import { publicCacheHeaders } from "@/lib/http-cache";

export const dynamic = "force-dynamic";

/** GET /api/products/[slug] — single product by slug, 404 JSON when missing. */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }
  return NextResponse.json(product, { headers: publicCacheHeaders() });
}

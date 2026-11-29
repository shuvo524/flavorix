import { NextRequest, NextResponse } from "next/server";
import { getProducts, type ProductFilters } from "@/lib/queries";
import { getCollection, COLLECTIONS, toClient, toObjectId } from "@/lib/db";
import { publicCacheHeaders } from "@/lib/http-cache";
import type { Product } from "@/lib/types";

export const dynamic = "force-dynamic";

const SORTS = ["featured", "newest", "price-asc", "price-desc", "best-selling"] as const;

function numParam(value: string | null): number | undefined {
  if (value === null || value === "") return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function flagParam(value: string | null): true | undefined {
  return value === "true" ? true : undefined;
}

/**
 * GET /api/products
 * Query params: audience, category, q, minPrice, maxPrice, size, color,
 * inStock, isNew, isBestSeller, isTrending, isFeatured, sort, page,
 * pageSize — plus `ids` (comma-separated product ids, used by the
 * wishlist page to fetch saved products in one call).
 * Returns ProductListResponse JSON.
 */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;

  // Wishlist lookup: fetch a specific set of products by id, in the
  // order requested. Unknown/invalid ids are silently skipped.
  const idsParam = sp.get("ids");
  if (idsParam !== null) {
    const ids = [...new Set(idsParam.split(",").map((s) => s.trim()).filter(Boolean))].slice(0, 100);
    const oids = ids
      .map((id) => toObjectId(id))
      .filter((oid): oid is NonNullable<typeof oid> => oid !== null);
    const col = await getCollection(COLLECTIONS.products);
    const docs = oids.length > 0 ? await col.find({ _id: { $in: oids } }).toArray() : [];
    const products = docs.map((d) => toClient(d) as unknown as Product);
    const order = new Map(ids.map((id, i) => [id, i]));
    products.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
    return NextResponse.json(
      {
        products,
        total: products.length,
        page: 1,
        pageSize: products.length,
        totalPages: 1,
      },
      { headers: publicCacheHeaders() },
    );
  }

  const sortRaw = sp.get("sort");
  const sort = (SORTS as readonly string[]).includes(sortRaw ?? "")
    ? (sortRaw as ProductFilters["sort"])
    : undefined;

  const filters: ProductFilters = {
    audience: sp.get("audience") ?? undefined,
    category: sp.get("category") ?? undefined,
    q: sp.get("q") ?? undefined,
    minPrice: numParam(sp.get("minPrice")),
    maxPrice: numParam(sp.get("maxPrice")),
    size: sp.get("size") ?? undefined,
    color: sp.get("color") ?? undefined,
    inStock: flagParam(sp.get("inStock")),
    isNew: flagParam(sp.get("isNew")),
    isBestSeller: flagParam(sp.get("isBestSeller")),
    isTrending: flagParam(sp.get("isTrending")),
    isFeatured: flagParam(sp.get("isFeatured")),
    sort,
    page: numParam(sp.get("page")),
    pageSize: numParam(sp.get("pageSize")),
  };

  const result = await getProducts(filters);
  return NextResponse.json(result, { headers: publicCacheHeaders() });
}

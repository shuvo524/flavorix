/**
 * Server-side data access — direct MongoDB queries for Server Components.
 * Client components must use the /api/* routes instead (never import this
 * from client code). All functions return JSON-safe plain objects.
 *
 * CACHING: every query is wrapped in unstable_cache (Next.js Data Cache,
 * 60s revalidate, tag "products" / "categories"). Under load the
 * database is hit once per 60s per query variant instead of once per
 * request — that is what makes the storefront scalable. Admin product /
 * category mutations invalidate the tags on demand (see
 * src/lib/revalidate.ts), so edits show up immediately.
 *
 * Price/stock validation at checkout does NOT use these cached
 * functions — the orders and cart-validate routes read the database
 * directly, so a customer can never check out against stale stock.
 */
import { unstable_cache } from "next/cache";
import { getCollection, COLLECTIONS, toClient, escapeRegex } from "./db";
import type { Category, Product, ProductListResponse } from "./types";

/** Time-based revalidation for catalogue data (seconds). */
const REVALIDATE_SECONDS = 60;

export interface ProductFilters {
  audience?: string;
  category?: string;
  q?: string;
  minPrice?: number;
  maxPrice?: number;
  size?: string;
  color?: string;
  inStock?: boolean;
  isNew?: boolean;
  isBestSeller?: boolean;
  isTrending?: boolean;
  isFeatured?: boolean;
  sort?: "featured" | "newest" | "price-asc" | "price-desc" | "best-selling";
  page?: number;
  pageSize?: number;
}

export const getProducts = unstable_cache(
  async (filters: ProductFilters = {}): Promise<ProductListResponse> => {
    const col = await getCollection(COLLECTIONS.products);
    const query: Record<string, unknown> = {};
    if (filters.audience) query.audience = filters.audience;
    if (filters.category) query.category = filters.category;
    if (filters.q) {
      // Escape before $regex: raw user input like `(` throws and 500s
      // the search/listing endpoints (review 2026-11-21, S-1).
      const safeQ = escapeRegex(filters.q);
      query.$or = [
        { name: { $regex: safeQ, $options: "i" } },
        { description: { $regex: safeQ, $options: "i" } },
        { tags: { $regex: safeQ, $options: "i" } },
      ];
    }
    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      query.price = {};
      if (filters.minPrice !== undefined) (query.price as Record<string, number>).$gte = filters.minPrice;
      if (filters.maxPrice !== undefined) (query.price as Record<string, number>).$lte = filters.maxPrice;
    }
    if (filters.size) query.sizes = filters.size;
    if (filters.color) query.colors = filters.color;
    if (filters.inStock) query.stock = { $gt: 0 };
    if (filters.isNew) query.isNew = true;
    if (filters.isBestSeller) query.isBestSeller = true;
    if (filters.isTrending) query.isTrending = true;
    if (filters.isFeatured) query.isFeatured = true;

    const sortMap: Record<string, Record<string, 1 | -1>> = {
      featured: { isFeatured: -1, reviewCount: -1 },
      newest: { createdAt: -1 },
      "price-asc": { price: 1 },
      "price-desc": { price: -1 },
      "best-selling": { reviewCount: -1, rating: -1 },
    };
    const sort = sortMap[filters.sort || "featured"];
    const page = Math.max(1, filters.page || 1);
    const pageSize = Math.min(48, Math.max(1, filters.pageSize || 12));

    const [docs, total] = await Promise.all([
      col.find(query).sort(sort).skip((page - 1) * pageSize).limit(pageSize).toArray(),
      col.countDocuments(query),
    ]);

    return {
      products: docs.map((d) => toClient(d) as unknown as Product),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  },
  ["flavorix-products"],
  { tags: ["products"], revalidate: REVALIDATE_SECONDS },
);

export const getProductBySlug = unstable_cache(
  async (slug: string): Promise<Product | null> => {
    const col = await getCollection(COLLECTIONS.products);
    const doc = await col.findOne({ slug });
    return doc ? (toClient(doc) as unknown as Product) : null;
  },
  ["flavorix-product-by-slug"],
  { tags: ["products"], revalidate: REVALIDATE_SECONDS },
);

export const getProductById = unstable_cache(
  async (id: string): Promise<Product | null> => {
    const { toObjectId } = await import("./db");
    const oid = toObjectId(id);
    if (!oid) return null;
    const col = await getCollection(COLLECTIONS.products);
    const doc = await col.findOne({ _id: oid });
    return doc ? (toClient(doc) as unknown as Product) : null;
  },
  ["flavorix-product-by-id"],
  { tags: ["products"], revalidate: REVALIDATE_SECONDS },
);

export const getCategories = unstable_cache(
  async (): Promise<Category[]> => {
    const col = await getCollection(COLLECTIONS.categories);
    const docs = await col.find({}).sort({ name: 1 }).toArray();
    return docs.map((d) => toClient(d) as unknown as Category);
  },
  ["flavorix-categories"],
  { tags: ["categories"], revalidate: REVALIDATE_SECONDS },
);

/** Cached on primitives (not the whole product) so the cache key stays small. */
const getRelatedProductsCached = unstable_cache(
  async (category: string, audience: string, slug: string, limit: number): Promise<Product[]> => {
    const col = await getCollection(COLLECTIONS.products);
    const docs = await col
      .find({ category, slug: { $ne: slug } })
      .limit(limit)
      .toArray();
    if (docs.length >= limit) return docs.map((d) => toClient(d) as unknown as Product);
    const more = await col
      .find({ audience, slug: { $ne: slug }, category: { $ne: category } })
      .limit(limit - docs.length)
      .toArray();
    return [...docs, ...more].map((d) => toClient(d) as unknown as Product);
  },
  ["flavorix-related-products"],
  { tags: ["products"], revalidate: REVALIDATE_SECONDS },
);

export async function getRelatedProducts(product: Product, limit = 4): Promise<Product[]> {
  return getRelatedProductsCached(product.category, product.audience, product.slug, limit);
}

export const searchProducts = unstable_cache(
  async (q: string, limit = 8): Promise<Product[]> => {
    if (!q.trim()) return [];
    const { products } = await getProducts({ q, pageSize: limit });
    return products;
  },
  ["flavorix-search-products"],
  { tags: ["products"], revalidate: REVALIDATE_SECONDS },
);

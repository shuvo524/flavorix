import type { Product, ProductListResponse } from "@/lib/types";

/**
 * Client-side product fetching helpers. The API caps pageSize at 48,
 * so "fetch everything" walks pages until totalPages (bounded at 10
 * pages / 480 products — far above the current catalogue).
 */
export async function fetchAllProducts(): Promise<Product[]> {
  const all: Product[] = [];
  try {
    const firstRes = await fetch("/api/products?page=1&pageSize=48");
    if (!firstRes.ok) return [];
    const first = (await firstRes.json()) as ProductListResponse;
    all.push(...(first.products ?? []));
    const totalPages = Math.min(first.totalPages ?? 1, 10);
    for (let page = 2; page <= totalPages; page++) {
      const res = await fetch(`/api/products?page=${page}&pageSize=48`);
      if (!res.ok) break;
      const data = (await res.json()) as ProductListResponse;
      all.push(...(data.products ?? []));
    }
  } catch {
    return all;
  }
  return all;
}

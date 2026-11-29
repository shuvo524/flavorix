/**
 * Server-only helper: derive filter options (portions) from the live
 * catalogue so the listing filters always match the real foods.
 * Import ONLY from Server Components — never from client code.
 */
import { getProducts } from "@/lib/queries";

export interface FilterOptions {
  sizes: string[];
}

const SIZE_ORDER = ["Regular", "Large"];

export async function getFilterOptions(): Promise<FilterOptions> {
  const sizes = new Set<string>();
  try {
    const first = await getProducts({ page: 1, pageSize: 48 });
    for (const p of first.products) {
      p.sizes.forEach((s) => sizes.add(s));
    }
    for (let page = 2; page <= Math.min(first.totalPages, 10); page++) {
      const next = await getProducts({ page, pageSize: 48 });
      for (const p of next.products) {
        p.sizes.forEach((s) => sizes.add(s));
      }
    }
  } catch {
    // Filters degrade to empty lists; the grid still renders.
  }
  const orderedSizes = [...sizes].sort((a, b) => {
    const ia = SIZE_ORDER.indexOf(a);
    const ib = SIZE_ORDER.indexOf(b);
    if (ia === -1 && ib === -1) return a.localeCompare(b);
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });
  return { sizes: orderedSizes };
}

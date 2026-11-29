/**
 * On-demand cache invalidation after admin mutations.
 *
 * Storefront data is cached with unstable_cache (tags "products" /
 * "categories", 60s revalidate — see src/lib/queries.ts) and product
 * detail pages are ISR. After a product/category changes, the admin
 * API routes call these helpers so the storefront shows the change
 * immediately instead of waiting out the 60s window.
 *
 * `{ expire: 0 }` (not the "max" profile): an admin who just saved a
 * change and opens the storefront must see it at once — the next
 * request blocks briefly on a fresh fetch instead of being served
 * the stale page.
 */
import { revalidatePath, revalidateTag } from "next/cache";

/**
 * Invalidate cached product data everywhere, plus the ISR page(s)
 * for the given slug(s). Listings and the homepage read through the
 * (now invalidated) data cache, so no path revalidation is needed
 * for them. Pass both the old and the new slug when a slug changes.
 */
export function revalidateProducts(slugs: string[] = []): void {
  revalidateTag("products", { expire: 0 });
  for (const slug of new Set(slugs.filter(Boolean))) {
    revalidatePath(`/products/${slug}`);
  }
}

/** Invalidate cached category data (homepage cards, listing filters). */
export function revalidateCategories(): void {
  revalidateTag("categories", { expire: 0 });
}

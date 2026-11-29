import type { MetadataRoute } from "next";
import { brand } from "@/config/brand";
import { seedProducts } from "@/lib/seed-data";

export const revalidate = 3600;

const STATIC_ROUTES: Array<{ path: string; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"]; priority: number }> = [
  { path: "", changeFrequency: "daily", priority: 1 },
  { path: "/products", changeFrequency: "daily", priority: 0.9 },
  { path: "/collections/men", changeFrequency: "daily", priority: 0.8 },
  { path: "/collections/women", changeFrequency: "daily", priority: 0.8 },
  { path: "/collections/kids", changeFrequency: "daily", priority: 0.8 },
  { path: "/collections/new-arrivals", changeFrequency: "daily", priority: 0.8 },
  { path: "/collections/best-sellers", changeFrequency: "daily", priority: 0.8 },
  { path: "/about", changeFrequency: "monthly", priority: 0.5 },
  { path: "/contact", changeFrequency: "monthly", priority: 0.5 },
  { path: "/faq", changeFrequency: "monthly", priority: 0.5 },
  { path: "/privacy-policy", changeFrequency: "yearly", priority: 0.3 },
  { path: "/terms", changeFrequency: "yearly", priority: 0.3 },
  { path: "/return-policy", changeFrequency: "yearly", priority: 0.3 },
  { path: "/track-order", changeFrequency: "monthly", priority: 0.4 },
];

/**
 * Sitemap: static routes + every product page. Product slugs come from
 * the live database; when the DB is unreachable at build time (or
 * MONGODB_URI is unset), it falls back to the seed-data slugs so the
 * build never fails on the sitemap. The db module is imported
 * dynamically on purpose — a static import would throw at import time
 * when MONGODB_URI is missing.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = brand.seo.siteUrl.replace(/\/$/, "");
  const now = new Date();

  let productEntries: MetadataRoute.Sitemap = [];
  try {
    const { getCollection, COLLECTIONS } = await import("@/lib/db");
    const col = await getCollection(COLLECTIONS.products);
    const docs = await col
      .find({}, { projection: { slug: 1, updatedAt: 1 } })
      .toArray();
    productEntries = (docs as unknown as Array<Record<string, unknown>>)
      .filter((d): d is { slug: string; updatedAt?: unknown } => typeof d.slug === "string")
      .map((d) => ({
        url: `${base}/products/${d.slug}`,
        lastModified:
          d.updatedAt instanceof Date
            ? d.updatedAt
            : typeof d.updatedAt === "string"
              ? new Date(d.updatedAt)
              : now,
        changeFrequency: "weekly" as const,
        priority: 0.7,
      }));
  } catch {
    // DB unreachable at build time — fall back to the seed catalogue.
    productEntries = seedProducts.map((p) => ({
      url: `${base}/products/${p.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    }));
  }

  return [
    ...STATIC_ROUTES.map((r) => ({
      url: `${base}${r.path}`,
      lastModified: now,
      changeFrequency: r.changeFrequency,
      priority: r.priority,
    })),
    ...productEntries,
  ];
}

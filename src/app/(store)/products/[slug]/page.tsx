// ISR: product pages are prerendered at build when the database is
// reachable (see generateStaticParams), otherwise generated on first
// visit — either way cached for 60s. Admin edits invalidate the page
// on demand via src/lib/revalidate.ts.

import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { brand } from "@/config/brand";
import { getProductBySlug, getRelatedProducts } from "@/lib/queries";
import { ProductCard } from "@/components/store/product-card";
import { ProductDetail } from "@/components/store/product-detail";
import { FoodReviews } from "@/components/store/food-reviews";
import { RecentlyViewed } from "@/components/store/recently-viewed";

export const revalidate = 60;

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

/**
 * Pre-render every product page at build time when the database is
 * reachable (Vercel builds have MONGODB_URI); fall back to an empty
 * list when it isn't, so `next build` still passes with no database
 * — pages then generate on first visit and cache for 60s (ISR).
 * The 3s timeout keeps a dead database from stalling the build
 * (the driver's default server-selection timeout is 30s).
 */
export async function generateStaticParams() {
  try {
    const { getCollection, COLLECTIONS } = await import("@/lib/db");
    const col = await getCollection(COLLECTIONS.products);
    const docs = await Promise.race([
      col.find({}, { projection: { slug: 1 } }).toArray(),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("generateStaticParams timed out")), 3000),
      ),
    ]);
    return docs.map((d) => ({ slug: String((d as { slug?: unknown }).slug) }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product Not Found" };
  return {
    title: product.name,
    description: product.description.slice(0, 160),
    openGraph: {
      type: "website",
      title: `${product.name} | ${brand.name}`,
      description: product.description.slice(0, 160),
      images: product.images[0] ? [{ url: product.images[0], alt: product.name }] : undefined,
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const related = await getRelatedProducts(product, 4);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: product.images.map((src) =>
      src.startsWith("http") ? src : `${brand.seo.siteUrl}${src}`,
    ),
    sku: product.sku,
    brand: { "@type": "Brand", name: brand.name },
    aggregateRating:
      product.reviewCount > 0
        ? {
            "@type": "AggregateRating",
            ratingValue: product.rating,
            reviewCount: product.reviewCount,
          }
        : undefined,
    offers: {
      "@type": "Offer",
      priceCurrency: brand.currency.code,
      price: product.price,
      availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: `${brand.seo.siteUrl}/products/${product.slug}`,
    },
  };

  return (
    // pb-28 on mobile: the fixed sticky Add-to-Cart bar (ProductDetail)
    // must never cover the reviews / related sections at the page bottom.
    <div className="mx-auto w-full max-w-7xl px-4 pb-28 pt-8 sm:px-6 sm:pt-10 lg:pb-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1 text-sm text-muted">
        <Link href="/" className="hover:text-ink hover:underline">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden />
        <Link href="/products" className="hover:text-ink hover:underline">
          Menu
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden />
        <Link
          href={`/products?category=${product.category}`}
          className="capitalize hover:text-ink hover:underline"
        >
          {product.category}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden />
        <span aria-current="page" className="min-w-0 truncate text-ink">
          {product.name}
        </span>
      </nav>

      <ProductDetail product={product} />

      <FoodReviews product={product} />

      {related.length > 0 && (
        <section aria-labelledby="related-heading" className="mt-14">
          <h2 id="related-heading" className="font-display text-xl font-bold text-ink sm:text-2xl">
            You May Also Like
          </h2>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      <RecentlyViewed currentSlug={product.slug} />
    </div>
  );
}
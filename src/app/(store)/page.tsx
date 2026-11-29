export const dynamic = "force-dynamic";

// Deliberately dynamic (not ISR): the homepage is entirely data-driven,
// so prerendering it at build time would require a live database during
// `next build` — and this repo guarantees the build passes with no
// .env.local (see src/lib/db.ts). Scalability comes from the Data Cache
// instead: every query below is cached 60s via unstable_cache
// (src/lib/queries.ts), so the database sees ~1 query per minute per
// section no matter how many visitors arrive. Rendering itself is cheap
// and scales horizontally on Vercel.

import Image from "next/image";
import Link from "next/link";
import { unstable_cache } from "next/cache";
import { ArrowRight, BadgeCheck } from "lucide-react";
import { InstagramIcon } from "@/components/store/social-icons";
import { brand } from "@/config/brand";
import { getCategories, getProductById, getProducts } from "@/lib/queries";
import { getCollection, COLLECTIONS, toClient } from "@/lib/db";
import type { Category, Product, Review } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/store/product-card";
import { NewsletterForm } from "@/components/store/newsletter-form";
import { RatingStars } from "@/components/store/rating-stars";

export const metadata = {
  title: brand.seo.title,
  description: brand.seo.description,
};

interface ReviewWithProduct extends Review {
  productName?: string;
  productSlug?: string;
}

/**
 * Homepage reviews from the reviews collection; empty when unseeded.
 * Cached 5 minutes — reviews change rarely (seed-only, no admin UI).
 */
const getHomepageReviews = unstable_cache(
  async (): Promise<ReviewWithProduct[]> => {
    try {
      const col = await getCollection(COLLECTIONS.reviews);
      const docs = await col.find({}).sort({ createdAt: -1 }).limit(4).toArray();
      const reviews = docs.map((d) => toClient(d) as unknown as Review);
      return await Promise.all(
        reviews.map(async (r) => {
          if (!r.productId) return r;
          try {
            const product = await getProductById(r.productId);
            return product ? { ...r, productName: product.name, productSlug: product.slug } : r;
          } catch {
            return r;
          }
        }),
      );
    } catch {
      return [];
    }
  },
  ["flavorix-homepage-reviews"],
  { tags: ["reviews"], revalidate: 300 },
);

function SectionHeader({
  id,
  title,
  subtitle,
  viewAllHref,
}: {
  id: string;
  title: string;
  subtitle?: string;
  viewAllHref?: string;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 id={id} className="font-display text-2xl font-bold text-ink sm:text-3xl">
          {title}
        </h2>
        {subtitle && <p className="mt-1 text-sm text-muted sm:text-base">{subtitle}</p>}
      </div>
      {viewAllHref && (
        <Button variant="outline" size="sm" asChild>
          <Link href={viewAllHref}>
            View All <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      )}
    </div>
  );
}

function ProductRow({ products }: { products: Product[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}

function CategoryCard({ category }: { category: Category }) {
  return (
    <Link
      href={`/products?category=${category.slug}`}
      className="group relative block overflow-hidden rounded-lg bg-paper"
    >
      <span className="relative block aspect-[4/5] w-full">
        <Image
          src={category.image}
          alt={category.name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />
      </span>
      <span className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-black/55 px-3 py-2.5 text-white backdrop-blur-[2px]">
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">{category.name}</span>
          <span className="block text-xs text-white/80">Explore</span>
        </span>
        <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </span>
    </Link>
  );
}

export default async function HomePage() {
  const [newArrivals, bestSellers, trending, featured, categories, reviews] = await Promise.all([
    getProducts({ isNew: true, sort: "newest", pageSize: 8 }),
    getProducts({ isBestSeller: true, sort: "best-selling", pageSize: 8 }),
    getProducts({ isTrending: true, sort: "featured", pageSize: 8 }),
    getProducts({ isFeatured: true, sort: "featured", pageSize: 4 }),
    getCategories(),
    getHomepageReviews(),
  ]);

  // Fallbacks keep the homepage full when flags are thin in the seed data.
  const featuredProducts = featured.products.length > 0 ? featured.products : bestSellers.products.slice(0, 4);
  const galleryImages = [
    ...bestSellers.products.slice(0, 3).map((p) => ({ src: p.images[0], alt: p.name, href: `/products/${p.slug}` })),
    ...newArrivals.products.slice(0, 3).map((p) => ({ src: p.images[0], alt: p.name, href: `/products/${p.slug}` })),
  ].filter((g) => Boolean(g.src));

  return (
    <div>
      {/* 3. Hero */}
      <section aria-label="Featured" className="relative overflow-hidden bg-night">
        <div className="relative h-[70vh] min-h-[480px] w-full max-h-[720px]">
          <Image
            src={brand.hero.image}
            alt={brand.hero.imageAlt}
            fill
            sizes="100vw"
            className="object-cover"
            priority
          />
          <div className="absolute inset-0 bg-black/45" aria-hidden />
          <div className="absolute inset-0 mx-auto flex w-full max-w-7xl flex-col items-start justify-center px-4 sm:px-6">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-beige sm:text-sm">
              {brand.tagline}
            </p>
            <h1 className="mt-3 max-w-2xl font-display text-4xl font-bold leading-tight text-white sm:text-5xl lg:text-6xl">
              {brand.hero.heading}
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">
              {brand.hero.description}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button size="lg" asChild className="bg-accent text-black hover:bg-accent-dark">
                <Link href={brand.hero.primaryCta.href}>{brand.hero.primaryCta.label}</Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                asChild
                className="border-white bg-transparent text-white hover:bg-accent hover:text-black hover:border-accent"
              >
                <Link href={brand.hero.secondaryCta.href}>{brand.hero.secondaryCta.label}</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Shop By Category */}
      {categories.length > 0 && (
        <section aria-labelledby="categories-heading" className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
          <SectionHeader
            id="categories-heading"
            title="Explore Our Menu"
            subtitle="From classic burgers to biriyani — something for everyone."
            viewAllHref="/products"
          />
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {categories.map((c) => (
              <CategoryCard key={c.id} category={c} />
            ))}
          </div>
        </section>
      )}

      {/* 5. New Arrivals */}
      {newArrivals.products.length > 0 && (
        <section aria-labelledby="new-arrivals-heading" className="mx-auto w-full max-w-7xl px-4 pb-12 sm:px-6 sm:pb-16">
          <SectionHeader
            id="new-arrivals-heading"
            title="New On The Menu"
            subtitle="Fresh dishes, just landed."
            viewAllHref="/collections/new-arrivals"
          />
          <ProductRow products={newArrivals.products} />
        </section>
      )}

      {/* 6. Best Sellers */}
      {bestSellers.products.length > 0 && (
        <section aria-labelledby="best-sellers-heading" className="bg-card py-12 sm:py-16">
          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
            <SectionHeader
              id="best-sellers-heading"
              title="Best Sellers"
              subtitle="The dishes everyone keeps coming back for."
              viewAllHref="/collections/best-sellers"
            />
            <ProductRow products={bestSellers.products} />
          </div>
        </section>
      )}

      {/* 7. Featured Collection */}
      <section aria-labelledby="featured-heading" className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="grid overflow-hidden rounded-lg border border-line bg-card md:grid-cols-2">
          <div className="relative aspect-[4/3] w-full md:aspect-auto md:min-h-[360px]">
            <Image
              src={brand.featuredCollection.image}
              alt={brand.featuredCollection.imageAlt}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
              loading="lazy"
            />
          </div>
          <div className="flex flex-col items-start justify-center px-6 py-10 sm:px-10">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-muted">Chef&apos;s Special</p>
            <h2 id="featured-heading" className="mt-3 font-display text-3xl font-bold leading-tight text-ink sm:text-4xl">
              {brand.featuredCollection.heading}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
              {brand.featuredCollection.description}
            </p>
            <Button size="lg" asChild className="mt-6">
              <Link href={brand.featuredCollection.cta.href}>{brand.featuredCollection.cta.label}</Link>
            </Button>
          </div>
        </div>
        {featuredProducts.length > 0 && (
          <div className="mt-8">
            <ProductRow products={featuredProducts} />
          </div>
        )}
      </section>

      {/* 8. Trending Products */}
      {trending.products.length > 0 && (
        <section aria-labelledby="trending-heading" className="bg-card py-12 sm:py-16">
          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
            <SectionHeader
              id="trending-heading"
              title="Trending Now"
              subtitle="What everyone is talking about this week."
              viewAllHref="/products?sort=best-selling"
            />
            <ProductRow products={trending.products} />
          </div>
        </section>
      )}

      {/* 9. Promo Banner */}
      <section aria-label="Promotion" className="bg-beige">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center px-4 py-12 text-center sm:px-6 sm:py-16">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-ink/60">Limited Time Offer</p>
          <h2 className="mt-3 font-display text-3xl font-bold text-ink sm:text-4xl">{brand.promo.heading}</h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink/80 sm:text-base">
            {brand.promo.description}
          </p>
          <Button size="lg" asChild className="mt-6">
            <Link href={brand.promo.cta.href}>{brand.promo.cta.label}</Link>
          </Button>
        </div>
      </section>

      {/* 10. Customer Reviews */}
      {reviews.length > 0 && (
        <section aria-labelledby="reviews-heading" className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
          <SectionHeader
            id="reviews-heading"
            title="What Our Customers Say"
            subtitle="Real reviews from verified purchases across Bangladesh."
          />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {reviews.map((review) => (
              <figure key={review.id} className="flex flex-col rounded-lg border border-line bg-card p-5 shadow-card">
                <RatingStars rating={review.rating} />
                <blockquote className="mt-3 flex-1 text-sm leading-relaxed text-ink/85">
                  &ldquo;{review.text}&rdquo;
                </blockquote>
                <figcaption className="mt-4 border-t border-line pt-3">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                    {review.customerName}
                    {review.verifiedPurchase && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
                        <BadgeCheck className="h-3.5 w-3.5" aria-hidden /> Verified Purchase
                      </span>
                    )}
                  </p>
                  {review.productName && (
                    <p className="mt-1 text-xs text-muted">
                      {review.productSlug ? (
                        <Link href={`/products/${review.productSlug}`} className="hover:underline">
                          {review.productName}
                        </Link>
                      ) : (
                        review.productName
                      )}
                    </p>
                  )}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* 11. Newsletter */}
      <section aria-labelledby="newsletter-heading" className="bg-card py-12 sm:py-16">
        <div className="mx-auto w-full max-w-7xl px-4 text-center sm:px-6">
          <h2 id="newsletter-heading" className="font-display text-2xl font-bold text-ink sm:text-3xl">
            Join The Flavorix Family
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted sm:text-base">
            New dishes, exclusive offers and tasty updates — straight to your inbox. No spam, ever.
          </p>
          <div className="mt-6">
            <NewsletterForm />
          </div>
        </div>
      </section>

      {/* 12. Instagram Gallery */}
      {galleryImages.length > 0 && (
        <section aria-labelledby="instagram-heading" className="mx-auto w-full max-w-7xl px-4 pb-12 sm:px-6 sm:pb-16">
          <SectionHeader
            id="instagram-heading"
            title="On Instagram"
            subtitle={`Follow @${brand.name.toLowerCase()} for daily food inspiration.`}
          />
          <div className="grid grid-cols-3 gap-2 sm:gap-3 lg:grid-cols-6">
            {galleryImages.slice(0, 6).map((g, i) => (
              <Link
                key={g.src + i}
                href={g.href}
                className="group relative block aspect-square overflow-hidden rounded-lg bg-paper"
                aria-label={g.alt}
              >
                <Image
                  src={g.src}
                  alt={g.alt}
                  fill
                  sizes="(max-width: 640px) 33vw, 16vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                  loading="lazy"
                />
                <span className="absolute inset-0 flex items-center justify-center bg-black/0 text-white opacity-0 transition group-hover:bg-black/40 group-hover:opacity-100">
                  <InstagramIcon className="h-6 w-6" />
                </span>
              </Link>
            ))}
          </div>
          <div className="mt-6 text-center">
            <Button variant="outline" asChild>
              <a href={brand.social.instagram} target="_blank" rel="noopener noreferrer">
                <InstagramIcon className="h-4 w-4" /> Follow on Instagram
              </a>
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}
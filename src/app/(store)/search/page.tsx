export const dynamic = "force-dynamic";

// Live catalogue data — render per request, never prerender at build time.

import Link from "next/link";
import { SearchX } from "lucide-react";
import { getCategories, getProducts } from "@/lib/queries";
import { ProductCard } from "@/components/store/product-card";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Search",
  description: "Search the menu by name, category or keyword.",
};

const POPULAR_SEARCHES = ["Burger", "Pizza", "Biriyani", "Pasta", "Brownie", "Coffee"];

interface SearchPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const rawQ = params.q;
  const q = (Array.isArray(rawQ) ? rawQ[0] : rawQ ?? "").trim();

  if (!q) {
    const categories = await getCategories();
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
        <h1 className="font-display text-3xl font-bold text-ink">Search</h1>
        <p className="mt-2 text-sm text-muted sm:text-base">
          Type a product name, category or keyword in the search bar above — or start with a popular search.
        </p>
        <div className="mt-6">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">Popular searches</p>
          <div className="flex flex-wrap gap-2">
            {POPULAR_SEARCHES.map((term) => (
              <Link
                key={term}
                href={`/search?q=${encodeURIComponent(term)}`}
                className="rounded-full border border-line bg-card px-4 py-2 text-sm text-ink transition hover:border-accent"
              >
                {term}
              </Link>
            ))}
          </div>
        </div>
        {categories.length > 0 && (
          <div className="mt-10">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">
              Or browse a category
            </p>
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => (
                <Link
                  key={c.slug}
                  href={`/products?category=${c.slug}`}
                  className="rounded-full border border-line bg-card px-4 py-2 text-sm text-ink transition hover:border-accent"
                >
                  {c.name}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  const { products, total } = await getProducts({ q, pageSize: 24, sort: "featured" });

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="font-display text-3xl font-bold text-ink">
        Results for &ldquo;<span className="break-words">{q}</span>&rdquo;
      </h1>
      <p className="mt-2 text-sm text-muted" role="status">
        {total} {total === 1 ? "product" : "products"} found
      </p>

      {products.length === 0 ? (
        <div className="mt-8 flex flex-col items-center rounded-lg border border-line bg-card px-6 py-16 text-center">
          <SearchX className="h-12 w-12 text-muted" aria-hidden />
          <h2 className="mt-4 font-display text-xl font-semibold">No results for &ldquo;{q}&rdquo;</h2>
          <p className="mt-2 max-w-md text-sm text-muted">
            Check your spelling, try a more general word (e.g. &ldquo;burger&rdquo; instead of a full dish
            name), or browse one of these instead.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {POPULAR_SEARCHES.map((term) => (
              <Link
                key={term}
                href={`/search?q=${encodeURIComponent(term)}`}
                className="rounded-full border border-line bg-paper px-3 py-1.5 text-sm text-ink transition hover:border-accent"
              >
                {term}
              </Link>
            ))}
          </div>
          <Button asChild className="mt-8">
            <Link href="/products">Browse All Products</Link>
          </Button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
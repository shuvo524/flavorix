// Dynamic by necessity: the listing reads searchParams (filters,
// sorting, pagination), and without Cache Components / PPR that opts
// the whole route into per-request rendering — a `revalidate` export
// would be inert here. Scalability comes from the Data Cache instead:
// the list reads through unstable_cache (60s, src/lib/queries.ts), so
// the database is hit once per minute per filter combination, not per
// visit, and the <Suspense> boundary still streams the shell first.

import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight } from "lucide-react";
import { getCategories, getProducts, type ProductFilters } from "@/lib/queries";
import { getFilterOptions } from "@/components/store/filter-options";
import { ProductListing, type SortValue } from "@/components/store/product-listing";
import { Reveal } from "@/components/store/motion-kit";
import { Skeleton } from "@/components/ui/label-badge";

export const metadata = {
  title: "Our Menu",
  description: "Browse the full menu — burgers, pizza, pasta, biriyani, Thai, Chinese and more.",
};

const SORT_VALUES: SortValue[] = ["featured", "newest", "price-asc", "price-desc", "best-selling"];

interface ProductsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function ListingSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4" aria-label="Loading products">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="space-y-3">
          <Skeleton className="aspect-[3/4] w-full" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      ))}
    </div>
  );
}

async function ProductsContent({ searchParams }: ProductsPageProps) {
  const params = await searchParams;
  const first = (v: string | string[] | undefined): string | undefined =>
    Array.isArray(v) ? v[0] : v;

  const sortParam = first(params.sort);
  const sort: SortValue = SORT_VALUES.includes(sortParam as SortValue)
    ? (sortParam as SortValue)
    : "featured";
  const page = Math.max(1, Number(first(params.page)) || 1);
  const minPrice = first(params.minPrice);
  const maxPrice = first(params.maxPrice);

  const filters: ProductFilters = {
    category: first(params.category),
    size: first(params.size),
    minPrice: minPrice && !Number.isNaN(Number(minPrice)) ? Number(minPrice) : undefined,
    maxPrice: maxPrice && !Number.isNaN(Number(maxPrice)) ? Number(maxPrice) : undefined,
    inStock: first(params.inStock) === "1" ? true : undefined,
    sort,
    page,
    pageSize: 12,
  };

  const [{ products, total, totalPages }, categories, options] = await Promise.all([
    getProducts(filters),
    getCategories(),
    getFilterOptions(),
  ]);

  return (
    <ProductListing
      products={products}
      total={total}
      page={page}
      totalPages={totalPages}
      categories={categories}
      sizes={options.sizes}
    />
  );
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1 text-sm text-muted">
        <Link href="/" className="hover:text-ink hover:underline">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden />
        <span aria-current="page" className="text-ink">
          Menu
        </span>
      </nav>
      <Reveal>
        <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">Our Menu</h1>
        <p className="mt-2 text-sm text-muted sm:text-base">
          Every dish on the menu — filter by category, price and rating.
        </p>
      </Reveal>
      <div className="mt-8">
        <Suspense fallback={<ListingSkeleton />}>
          <ProductsContent searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
// Dynamic by necessity: like /products, this page reads searchParams
// (filters, sorting, pagination), and without Cache Components / PPR
// that opts the whole route into per-request rendering — a `revalidate`
// export would be inert here. Scalability comes from the Data Cache
// instead: the list reads through unstable_cache (60s,
// src/lib/queries.ts), and the <Suspense> boundary streams the shell
// first. (generateStaticParams below only fixes the known slugs.)

import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { ChevronRight } from "lucide-react";
import { notFound } from "next/navigation";
import { getCategories, getProducts, type ProductFilters } from "@/lib/queries";
import { getFilterOptions } from "@/components/store/filter-options";
import { ProductListing, type SortValue } from "@/components/store/product-listing";
import { Skeleton } from "@/components/ui/label-badge";

const SORT_VALUES: SortValue[] = ["featured", "newest", "price-asc", "price-desc", "best-selling"];

interface CollectionDef {
  title: string;
  description: string;
  /** Preset filters merged with the visitor's own filters. */
  filters: ProductFilters;
  /** URL params that must survive every filter/pagination link. */
  baseParams: Record<string, string>;
}

const COLLECTIONS: Record<string, CollectionDef> = {
  burgers: {
    title: "Burgers",
    description: "Juicy, flame-grilled burgers — our signature section.",
    filters: { category: "burgers" },
    baseParams: {},
  },
  pizza: {
    title: "Pizza",
    description: "Wood-fired pizza, hot and cheesy.",
    filters: { category: "pizza" },
    baseParams: {},
  },
  desserts: {
    title: "Desserts",
    description: "Sweet endings — brownies, cheesecake and more.",
    filters: { category: "desserts" },
    baseParams: {},
  },
  "new-arrivals": {
    title: "New Arrivals",
    description: "Fresh dishes, just landed — the newest items on the menu.",
    filters: { isNew: true },
    baseParams: {},
  },
  "best-sellers": {
    title: "Best Sellers",
    description: "The dishes everyone keeps coming back for.",
    filters: { isBestSeller: true },
    baseParams: {},
  },
};

export function generateStaticParams() {
  return Object.keys(COLLECTIONS).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const def = COLLECTIONS[slug];
  if (!def) return { title: "Collection Not Found" };
  return { title: def.title, description: def.description };
}

interface CollectionPageProps {
  params: Promise<{ slug: string }>;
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

async function CollectionContent({ slug, searchParams }: { slug: string; searchParams: CollectionPageProps["searchParams"] }) {
  const def = COLLECTIONS[slug];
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
    ...def.filters,
    category: first(params.category),
    size: first(params.size),
    color: first(params.color),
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
      colors={options.colors}
      baseParams={def.baseParams}
      emptyTitle={`No products in ${def.title} yet`}
      emptyDescription="Try different filters, or browse the full collection."
    />
  );
}

export default async function CollectionPage({ params, searchParams }: CollectionPageProps) {
  const { slug } = await params;
  const def = COLLECTIONS[slug];
  if (!def) notFound();

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1 text-sm text-muted">
        <Link href="/" className="hover:text-ink hover:underline">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden />
        <Link href="/products" className="hover:text-ink hover:underline">
          Shop
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden />
        <span aria-current="page" className="text-ink">
          {def.title}
        </span>
      </nav>
      <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">{def.title}</h1>
      <p className="mt-2 text-sm text-muted sm:text-base">{def.description}</p>
      <div className="mt-8">
        <Suspense fallback={<ListingSkeleton />}>
          <CollectionContent slug={slug} searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, PackageSearch, SlidersHorizontal, X } from "lucide-react";
import type { Category, Product } from "@/lib/types";
import { formatPrice } from "@/lib/format";
import { brand } from "@/config/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label-badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select-tabs";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ProductCard } from "@/components/store/product-card";
import { CategoryIcon } from "@/components/store/category-icons";
import { EASE_OUT } from "@/components/store/motion-kit";
import { cn } from "@/lib/utils";

export type SortValue = "featured" | "newest" | "price-asc" | "price-desc" | "best-selling";

const SORT_OPTIONS: { value: SortValue; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "best-selling", label: "Best Selling" },
];

const PRICE_PRESETS = [
  { label: "Under ৳1,000", min: "", max: "1000" },
  { label: "৳1,000 – ৳2,000", min: "1000", max: "2000" },
  { label: "৳2,000 – ৳3,000", min: "2000", max: "3000" },
  { label: "Over ৳3,000", min: "3000", max: "" },
];

interface ProductListingProps {
  products: Product[];
  total: number;
  page: number;
  totalPages: number;
  categories: Category[];
  sizes: string[];
  /** Preset filters from a collection page (e.g. audience=men) — kept in every URL. */
  baseParams?: Record<string, string>;
  /** Hide the category filter (collection pages already scope the list). */
  showCategoryFilter?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
}

/**
 * Shared listing UI for /products and /collections/[slug]: desktop
 * sidebar filters, mobile filter drawer, sort, grid, pagination.
 * All filter state lives in the URL so links are shareable.
 */
export function ProductListing({
  products,
  total,
  page,
  totalPages,
  categories,
  sizes,
  baseParams = {},
  showCategoryFilter = true,
  emptyTitle = "No foods found",
  emptyDescription = "Try different filters, or browse the full menu.",
}: ProductListingProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const reduceMotion = useReducedMotion();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [minInput, setMinInput] = useState(searchParams.get("minPrice") ?? "");
  const [maxInput, setMaxInput] = useState(searchParams.get("maxPrice") ?? "");

  const current = useMemo(() => {
    return {
      category: searchParams.get("category") ?? "",
      size: searchParams.get("size") ?? "",
      minPrice: searchParams.get("minPrice") ?? "",
      maxPrice: searchParams.get("maxPrice") ?? "",
      inStock: searchParams.get("inStock") === "1",
      sort: (searchParams.get("sort") as SortValue | null) ?? "featured",
    };
  }, [searchParams]);

  const activeFilterCount = [
    current.category,
    current.size,
    current.minPrice,
    current.maxPrice,
    current.inStock ? "1" : "",
  ].filter(Boolean).length;

  const buildHref = (changes: Record<string, string | null>, resetPage = true): string => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(baseParams)) params.set(k, v);
    for (const [k, v] of Object.entries(changes)) {
      if (v === null || v === "") params.delete(k);
      else params.set(k, v);
    }
    if (resetPage) params.delete("page");
    const qs = params.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  };

  const navigate = (changes: Record<string, string | null>) => {
    router.push(buildHref(changes));
  };

  const clearAll = () => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(baseParams)) params.set(k, v);
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
    setMinInput("");
    setMaxInput("");
  };

  const applyPrice = () => {
    const min = minInput.trim();
    const max = maxInput.trim();
    if (min && Number.isNaN(Number(min))) return;
    if (max && Number.isNaN(Number(max))) return;
    navigate({ minPrice: min || null, maxPrice: max || null });
  };

  const pageNumbers = useMemo(() => {
    const pages: number[] = [];
    const start = Math.max(1, Math.min(page - 2, totalPages - 4));
    const end = Math.min(totalPages, start + 4);
    for (let p = start; p <= end; p++) pages.push(p);
    return pages;
  }, [page, totalPages]);

  const filterBody = (
    <div className="space-y-6">
      {showCategoryFilter && categories.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-ink">Category</legend>
          <ul className="space-y-1">
            <li>
              <button
                type="button"
                onClick={() => navigate({ category: null })}
                className={cn(
                  "w-full rounded-md px-2 py-1.5 text-left text-sm transition hover:bg-paper",
                  !current.category ? "font-semibold text-ink" : "text-muted",
                )}
              >
                All Categories
              </button>
            </li>
            {categories.map((c) => (
              <li key={c.slug}>
                <button
                  type="button"
                  onClick={() => navigate({ category: c.slug })}
                  className={cn(
                    "flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-sm transition hover:bg-paper",
                    current.category === c.slug ? "font-semibold text-ink" : "text-muted",
                  )}
                >
                  <span>{c.name}</span>
                  {typeof c.productCount === "number" && (
                    <span className="text-xs text-muted">({c.productCount})</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </fieldset>
      )}

      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-ink">Price</legend>
        <div className="flex flex-wrap gap-2">
          {PRICE_PRESETS.map((preset) => {
            const active = current.minPrice === preset.min && current.maxPrice === preset.max;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setMinInput(preset.min);
                  setMaxInput(preset.max);
                  navigate({ minPrice: preset.min || null, maxPrice: preset.max || null });
                }}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs transition",
                  active ? "border-accent bg-accent text-black" : "border-line bg-card text-ink hover:border-accent",
                )}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex items-center gap-2">
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            placeholder="Min"
            aria-label="Minimum price"
            value={minInput}
            onChange={(e) => setMinInput(e.target.value)}
            className="h-9"
          />
          <span className="text-muted">–</span>
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            placeholder="Max"
            aria-label="Maximum price"
            value={maxInput}
            onChange={(e) => setMaxInput(e.target.value)}
            className="h-9"
          />
          <Button type="button" size="sm" onClick={applyPrice}>
            Go
          </Button>
        </div>
      </fieldset>

      {sizes.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-ink">Portion</legend>
          <div className="flex flex-wrap gap-2">
            {sizes.map((size) => {
              const active = current.size === size;
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => navigate({ size: active ? null : size })}
                  aria-pressed={active}
                  className={cn(
                    "min-h-9 min-w-9 rounded-md border px-2.5 py-1.5 text-sm transition",
                    active ? "border-accent bg-accent text-black" : "border-line bg-card text-ink hover:border-accent",
                  )}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
        <input
          type="checkbox"
          checked={current.inStock}
          onChange={(e) => navigate({ inStock: e.target.checked ? "1" : null })}
          className="h-4 w-4 accent-black"
        />
        In stock only
      </label>

      {activeFilterCount > 0 && (
        <Button type="button" variant="outline" size="sm" onClick={clearAll}>
          <X className="h-4 w-4" /> Clear all filters ({activeFilterCount})
        </Button>
      )}
    </div>
  );

  return (
    <div className="flex gap-8">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 lg:block" aria-label="Filters">
        <div className="sticky top-24 rounded-lg border border-line bg-card p-5">{filterBody}</div>
      </aside>

      <div className="min-w-0 flex-1">
        {/* Category pills with icons — animated active pill */}
        {categories.length > 0 && (
          <div
            className="mb-5 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            role="tablist"
            aria-label="Food categories"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!current.category}
              onClick={() => navigate({ category: null })}
              className={cn(
                "relative flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
                !current.category ? "text-black" : "bg-card text-ink hover:text-accent",
              )}
            >
              {!current.category && (
                <motion.span
                  layoutId="category-pill"
                  transition={{ duration: 0.35, ease: EASE_OUT }}
                  className="absolute inset-0 rounded-full gradient-sun"
                />
              )}
              <span className="relative">All Foods</span>
            </button>
            {categories.map((c) => {
              const active = current.category === c.slug;
              return (
                <button
                  key={c.slug}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => navigate({ category: active ? null : c.slug })}
                  className={cn(
                    "relative flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
                    active ? "text-black" : "bg-card text-ink hover:text-accent",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="category-pill"
                      transition={{ duration: 0.35, ease: EASE_OUT }}
                      className="absolute inset-0 rounded-full gradient-sun"
                    />
                  )}
                  <CategoryIcon slug={c.slug} className="relative h-4 w-4" />
                  <span className="relative">{c.name}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Toolbar */}
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <p className="text-sm text-muted" role="status">
            {total} {total === 1 ? "food" : "foods"}
          </p>
          <div className="ml-auto flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="lg:hidden"
              onClick={() => setDrawerOpen(true)}
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filters
              {activeFilterCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-black">
                  {activeFilterCount}
                </span>
              )}
            </Button>
            <Label htmlFor="sort-select" className="sr-only">
              Sort products
            </Label>
            <Select
              value={current.sort}
              onValueChange={(v) => navigate({ sort: v === "featured" ? null : v })}
            >
              <SelectTrigger id="sort-select" className="w-44 sm:w-52">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                {SORT_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Grid / empty state */}
        {products.length === 0 ? (
          <div className="flex flex-col items-center rounded-lg border border-line bg-card px-6 py-16 text-center">
            <PackageSearch className="h-12 w-12 text-muted" aria-hidden />
            <h2 className="mt-4 font-display text-xl font-semibold">{emptyTitle}</h2>
            <p className="mt-2 max-w-sm text-sm text-muted">{emptyDescription}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {activeFilterCount > 0 && (
                <Button type="button" variant="outline" onClick={clearAll}>
                  Clear filters
                </Button>
              )}
              <Button asChild>
                <Link href="/products">Browse All Foods</Link>
              </Button>
            </div>
          </div>
        ) : (
          <motion.div layout className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
            <AnimatePresence mode="popLayout">
              {products.map((p) => (
                <motion.div
                  key={p.id}
                  layout
                  initial={reduceMotion ? false : { opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduceMotion ? undefined : { opacity: 0, scale: 0.92 }}
                  transition={{ duration: 0.3, ease: EASE_OUT }}
                >
                  <ProductCard product={p} />
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <nav aria-label="Pagination" className="mt-8 flex items-center justify-center gap-1.5">
            <Button variant="outline" size="icon" disabled={page <= 1} asChild={page > 1}>
              {page > 1 ? (
                <Link href={buildHref({ page: String(page - 1) }, false)} aria-label="Previous page">
                  <ChevronLeft className="h-4 w-4" />
                </Link>
              ) : (
                <span aria-hidden>
                  <ChevronLeft className="h-4 w-4" />
                </span>
              )}
            </Button>
            {pageNumbers.map((p) => (
              <Button
                key={p}
                variant={p === page ? "default" : "outline"}
                size="sm"
                className="min-w-9"
                asChild={p !== page}
              >
                {p !== page ? (
                  <Link href={buildHref({ page: String(p) }, false)} aria-label={`Page ${p}`}>
                    {p}
                  </Link>
                ) : (
                  <span aria-current="page">{p}</span>
                )}
              </Button>
            ))}
            <Button variant="outline" size="icon" disabled={page >= totalPages} asChild={page < totalPages}>
              {page < totalPages ? (
                <Link href={buildHref({ page: String(page + 1) }, false)} aria-label="Next page">
                  <ChevronRight className="h-4 w-4" />
                </Link>
              ) : (
                <span aria-hidden>
                  <ChevronRight className="h-4 w-4" />
                </span>
              )}
            </Button>
          </nav>
        )}

        <p className="mt-4 text-center text-xs text-muted">
          Prices in {brand.currency.code} ({brand.currency.symbol}) · Free shipping over{" "}
          {formatPrice(brand.delivery.freeShippingThreshold)}
        </p>
      </div>

      {/* Mobile filter drawer (bottom sheet) */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto rounded-t-lg px-5 pb-8">
          <SheetHeader className="mb-4">
            <SheetTitle>Filters</SheetTitle>
          </SheetHeader>
          {filterBody}
          <Button type="button" className="mt-6 w-full" onClick={() => setDrawerOpen(false)}>
            Show {total} {total === 1 ? "food" : "foods"}
          </Button>
        </SheetContent>
      </Sheet>
    </div>
  );
}

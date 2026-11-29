"use client";

import { useEffect, useState } from "react";
import type { Product } from "@/lib/types";
import { fetchAllProducts } from "@/components/store/client-api";
import { ProductCard } from "@/components/store/product-card";

const RECENTLY_VIEWED_KEY = "flavorix-recently-viewed";

interface RecentlyViewedProps {
  currentSlug: string;
}

/** Products the visitor viewed before, from localStorage. Renders nothing when empty. */
export function RecentlyViewed({ currentSlug }: RecentlyViewedProps) {
  const [products, setProducts] = useState<Product[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      let slugs: string[] = [];
      try {
        const raw = localStorage.getItem(RECENTLY_VIEWED_KEY);
        const parsed: unknown = raw ? JSON.parse(raw) : [];
        slugs = (Array.isArray(parsed) ? parsed : []).filter(
          (v): v is string => typeof v === "string" && v !== currentSlug,
        );
      } catch {
        slugs = [];
      }
      if (slugs.length === 0) {
        if (!cancelled) setProducts([]);
        return;
      }
      const all = await fetchAllProducts();
      if (cancelled) return;
      const bySlug = new Map(all.map((p) => [p.slug, p]));
      const ordered = slugs
        .map((s) => bySlug.get(s))
        .filter((p): p is Product => Boolean(p))
        .slice(0, 4);
      setProducts(ordered);
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [currentSlug]);

  if (!products || products.length === 0) return null;

  return (
    <section aria-labelledby="recently-viewed-heading" className="mt-14">
      <h2 id="recently-viewed-heading" className="font-display text-xl font-bold text-ink sm:text-2xl">
        Recently Viewed
      </h2>
      <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}

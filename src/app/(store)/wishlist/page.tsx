"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import type { Product } from "@/lib/types";
import { useCartStore, useWishlistStore } from "@/lib/stores";
import { defaultSpiceLevel, unitPrice } from "@/lib/food-pricing";
import { fetchAllProducts } from "@/components/store/client-api";
import { ProductCard } from "@/components/store/product-card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/label-badge";
import { useMounted } from "@/components/store/use-mounted";

export default function WishlistPage() {
  const mounted = useMounted();
  /** Loaded products, keyed by the wishlist ids they were loaded for. */
  const [loaded, setLoaded] = useState<{ key: string; products: Product[] } | null>(null);
  const ids = useWishlistStore((s) => s.ids);
  const toggleWishlist = useWishlistStore((s) => s.toggle);
  const addItem = useCartStore((s) => s.addItem);

  const idsKey = ids.join(",");

  useEffect(() => {
    if (!mounted || ids.length === 0) return;
    let cancelled = false;
    fetchAllProducts().then((all) => {
      if (cancelled) return;
      const byId = new Map(all.map((p) => [p.id, p]));
      setLoaded({
        key: idsKey,
        products: ids.map((id) => byId.get(id)).filter((p): p is Product => Boolean(p)),
      });
    });
    return () => {
      cancelled = true;
    };
  }, [mounted, ids, idsKey]);

  const products = loaded && loaded.key === idsKey ? loaded.products : null;

  const moveToCart = (product: Product) => {
    if (product.stock <= 0) return;
    const portion = product.sizes[0] ?? "Regular";
    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.images[0] ?? "",
      price: unitPrice(product, portion, []),
      size: portion,
      ...(defaultSpiceLevel(product) ? { spiceLevel: defaultSpiceLevel(product) } : {}),
      extras: [],
      quantity: 1,
    });
    toggleWishlist(product.id);
    toast.success("Moved to cart", { description: product.name });
  };

  if (!mounted || (ids.length > 0 && products === null)) {
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10" aria-label="Loading wishlist">
        <Skeleton className="h-9 w-40" />
        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="space-y-3">
              <Skeleton className="aspect-[3/4] w-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (ids.length === 0 || products === null || products.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-7xl flex-col items-center px-4 py-16 text-center sm:px-6 sm:py-24">
        <Heart className="h-14 w-14 text-muted" aria-hidden />
        <h1 className="mt-5 font-display text-2xl font-bold text-ink sm:text-3xl">Your wishlist is empty</h1>
        <p className="mt-2 max-w-sm text-sm text-muted sm:text-base">
          Tap the heart on any product to save it here for later.
        </p>
        <Button size="lg" asChild className="mt-7">
          <Link href="/products">Browse Products</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="font-display text-3xl font-bold text-ink">My Wishlist</h1>
      <p className="mt-1 text-sm text-muted" role="status">
        {products.length} {products.length === 1 ? "item" : "items"} saved
      </p>
      <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
        {products.map((p) => (
          <div key={p.id} className="flex min-w-0 flex-col gap-2">
            <ProductCard product={p} />
            <Button
              type="button"
              variant="beige"
              size="sm"
              className="w-full"
              disabled={p.stock <= 0}
              onClick={() => moveToCart(p)}
            >
              <ShoppingBag className="h-4 w-4" />
              {p.stock <= 0 ? "Out of Stock" : "Move to Cart"}
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}

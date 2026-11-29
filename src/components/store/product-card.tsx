"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { Check, Heart, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import type { Product } from "@/lib/types";
import { useCartStore, useWishlistStore } from "@/lib/stores";
import { discountPercent, formatPrice } from "@/lib/format";
import { defaultSpiceLevel, unitPrice } from "@/lib/food-pricing";
import { Badge } from "@/components/ui/label-badge";
import { Button } from "@/components/ui/button";
import { RatingStars } from "@/components/store/rating-stars";
import { useMounted } from "@/components/store/use-mounted";
import { Tilt } from "@/components/store/motion-kit";
import { cn } from "@/lib/utils";

interface ProductCardProps {
  product: Product;
}

/**
 * Food card: 3:4 image with 3D mouse tilt, badges, name, price +
 * compare-at + discount, rating, prep time, wishlist heart and
 * Quick Add (default portion/spice) with a success state.
 */
export function ProductCard({ product }: ProductCardProps) {
  const mounted = useMounted();
  const [added, setAdded] = useState(false);
  const addedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (addedTimer.current) clearTimeout(addedTimer.current);
    };
  }, []);

  const addItem = useCartStore((s) => s.addItem);
  const wishlistIds = useWishlistStore((s) => s.ids);
  const toggleWishlist = useWishlistStore((s) => s.toggle);
  const wished = mounted && wishlistIds.includes(product.id);

  const discount = discountPercent(product.price, product.compareAtPrice);
  const outOfStock = product.stock <= 0;
  const image = product.images[0] ?? "/foods/classic-burger.jpg";

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock) return;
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
    setAdded(true);
    if (addedTimer.current) clearTimeout(addedTimer.current);
    addedTimer.current = setTimeout(() => setAdded(false), 1400);
    toast.success("Added to cart", { description: product.name });
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product.id);
    toast.success(wished ? "Removed from wishlist" : "Saved to wishlist", {
      description: product.name,
    });
  };

  return (
    <motion.article
      whileHover={{ y: -5 }}
      transition={{ type: "spring", stiffness: 320, damping: 22 }}
      className="group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-card shadow-card transition-shadow hover:border-accent/40 hover:shadow-lift"
    >
      <Tilt max={7} className="relative block aspect-[3/4] w-full overflow-hidden bg-paper">
        <Link
          href={`/products/${product.slug}`}
          className="absolute inset-0"
          aria-label={product.name}
        >
          <Image
            src={image}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-110"
            loading="lazy"
          />
          <div className="absolute left-2 top-2 flex flex-col items-start gap-1">
            {product.isNew && <Badge variant="default">New</Badge>}
            {product.isBestSeller && <Badge variant="beige">Best Seller</Badge>}
            {discount !== null && <Badge variant="error">-{discount}%</Badge>}
            {outOfStock && <Badge variant="outline">Out of Stock</Badge>}
          </div>
        </Link>
      </Tilt>

      <button
        type="button"
        onClick={handleWishlist}
        aria-label={wished ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
        aria-pressed={wished}
        className="absolute right-2 top-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-card/90 shadow-card transition hover:scale-110 hover:bg-card"
      >
        <Heart className={cn("h-4 w-4", wished ? "fill-error text-error" : "text-ink")} />
      </button>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-3 sm:p-4">
        <Link href={`/products/${product.slug}`} className="min-w-0">
          <h3 className="truncate text-sm font-medium leading-snug text-ink hover:underline sm:text-base">
            {product.name}
          </h3>
        </Link>

        <div className="flex items-center gap-1.5">
          <RatingStars rating={product.rating} />
          <span className="text-xs text-muted">({product.reviewCount})</span>
        </div>

        {product.prepTimeMinutes ? (
          <p className="flex items-center gap-1 text-xs text-muted">
            Ready in ~{product.prepTimeMinutes} min
          </p>
        ) : null}

        <div className="mt-auto flex flex-wrap items-baseline gap-x-2 gap-y-0.5 pt-1">
          <span className="text-base font-semibold text-ink">{formatPrice(product.price)}</span>
          {product.compareAtPrice && product.compareAtPrice > product.price && (
            <span className="text-sm text-muted line-through">{formatPrice(product.compareAtPrice)}</span>
          )}
        </div>

        <motion.div whileTap={{ scale: 0.97 }} className="mt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className={cn(
              "w-full transition-colors",
              added && "border-accent bg-accent text-black hover:bg-accent",
            )}
            disabled={outOfStock}
            onClick={handleQuickAdd}
          >
            {added ? (
              <>
                <Check className="h-4 w-4" /> Added
              </>
            ) : (
              <>
                <ShoppingBag className="h-4 w-4" />
                {outOfStock ? "Out of Stock" : "Quick Add"}
              </>
            )}
          </Button>
        </motion.div>
      </div>
    </motion.article>
  );
}

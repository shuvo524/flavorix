"use client";

import Image from "next/image";
import Link from "next/link";
import { Heart, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import type { Product } from "@/lib/types";
import { useCartStore, useWishlistStore } from "@/lib/stores";
import { discountPercent, formatPrice } from "@/lib/format";
import { Badge } from "@/components/ui/label-badge";
import { Button } from "@/components/ui/button";
import { RatingStars } from "@/components/store/rating-stars";
import { ColorDot } from "@/components/store/color-dot";
import { useMounted } from "@/components/store/use-mounted";
import { cn } from "@/lib/utils";

interface ProductCardProps {
  product: Product;
}

/**
 * Product card: 3:4 image, badges, name, price + compare-at + discount,
 * rating, colour dots, wishlist heart and Quick Add (default size/colour).
 */
export function ProductCard({ product }: ProductCardProps) {
  const mounted = useMounted();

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
    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.images[0] ?? "",
      price: product.price,
      size: product.sizes[0] ?? "One Size",
      color: product.colors[0] ?? "Default",
      quantity: 1,
    });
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
    <article className="group relative flex min-w-0 flex-col overflow-hidden rounded-lg border border-line bg-card shadow-card transition-shadow hover:shadow-lift">
      <Link href={`/products/${product.slug}`} className="relative block aspect-[3/4] w-full overflow-hidden bg-paper" aria-label={product.name}>
        <Image
          src={image}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute left-2 top-2 flex flex-col items-start gap-1">
          {product.isNew && <Badge variant="default">New</Badge>}
          {product.isBestSeller && <Badge variant="beige">Best Seller</Badge>}
          {discount !== null && <Badge variant="error">-{discount}%</Badge>}
          {outOfStock && <Badge variant="outline">Out of Stock</Badge>}
        </div>
      </Link>

      <button
        type="button"
        onClick={handleWishlist}
        aria-label={wished ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
        aria-pressed={wished}
        className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-card/90 shadow-card transition hover:bg-card"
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

        {product.colors.length > 0 && (
          <div className="flex flex-wrap items-center gap-1" aria-label="Available colours">
            {product.colors.slice(0, 5).map((color) => (
              <ColorDot key={color} color={color} />
            ))}
            {product.colors.length > 5 && (
              <span className="text-xs text-muted">+{product.colors.length - 5}</span>
            )}
          </div>
        )}

        <div className="mt-auto flex flex-wrap items-baseline gap-x-2 gap-y-0.5 pt-1">
          <span className="text-base font-semibold text-ink">{formatPrice(product.price)}</span>
          {product.compareAtPrice && product.compareAtPrice > product.price && (
            <span className="text-sm text-muted line-through">{formatPrice(product.compareAtPrice)}</span>
          )}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-2 w-full"
          disabled={outOfStock}
          onClick={handleQuickAdd}
        >
          <ShoppingBag className="h-4 w-4" />
          {outOfStock ? "Out of Stock" : "Quick Add"}
        </Button>
      </div>
    </article>
  );
}

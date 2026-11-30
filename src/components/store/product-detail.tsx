"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  ChevronDown,
  Clock,
  Flame,
  Heart,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Truck,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import type { FoodExtra, Product, SpiceLevel } from "@/lib/types";
import { defaultSpiceLevel, unitPrice } from "@/lib/food-pricing";
import { useCartStore, useWishlistStore } from "@/lib/stores";
import { discountPercent, formatPrice } from "@/lib/format";
import { brand } from "@/config/brand";
import { Badge } from "@/components/ui/label-badge";
import { Button } from "@/components/ui/button";
import { RatingStars } from "@/components/store/rating-stars";
import { useMounted } from "@/components/store/use-mounted";
import { EASE_OUT, RollingNumber } from "@/components/store/motion-kit";
import { cn } from "@/lib/utils";

const RECENTLY_VIEWED_KEY = "flavorix-recently-viewed";

interface ProductDetailProps {
  product: Product;
}

/**
 * Interactive product details: gallery, variant + quantity selectors,
 * cart/wishlist actions, portion selector, accordions, sticky mobile bar.
 * Records the product in Recently Viewed (localStorage).
 */
export function ProductDetail({ product }: ProductDetailProps) {
  const router = useRouter();
  const mounted = useMounted();
  const [imageIndex, setImageIndex] = useState(0);
  const [size, setSize] = useState(product.sizes[0] ?? "Regular");
  const [spiceLevel, setSpiceLevel] = useState<SpiceLevel | undefined>(
    defaultSpiceLevel(product),
  );
  const [selectedExtraIds, setSelectedExtraIds] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);

  const offeredExtras: FoodExtra[] = product.extras ?? [];
  const chosenExtras = offeredExtras.filter((e) => selectedExtraIds.includes(e.id));
  // Display price only — the server recomputes it from the database.
  const currentUnitPrice = unitPrice(product, size, chosenExtras);
  const spiceLevels = product.spiceLevels ?? [];

  const addItem = useCartStore((s) => s.addItem);
  const wishlistIds = useWishlistStore((s) => s.ids);
  const toggleWishlist = useWishlistStore((s) => s.toggle);
  const wished = mounted && wishlistIds.includes(product.id);

  const discount = discountPercent(product.price, product.compareAtPrice);
  const outOfStock = product.stock <= 0;
  const lowStock = !outOfStock && product.stock <= 5;
  const maxQty = Math.min(Math.max(product.stock, 1), 10);
  const images = product.images.length > 0 ? product.images : ["/foods/classic-burger.jpg"];

  // Record in Recently Viewed.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(RECENTLY_VIEWED_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      const list = Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
      const next = [product.slug, ...list.filter((s) => s !== product.slug)].slice(0, 12);
      localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(next));
    } catch {
      // Recently Viewed is a nice-to-have.
    }
  }, [product.slug]);

  const addToCart = () => {
    if (outOfStock) return;
    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.images[0] ?? "",
      price: currentUnitPrice,
      size,
      ...(spiceLevel ? { spiceLevel } : {}),
      extras: chosenExtras,
      quantity,
    });
    const summary = [size, spiceLevel ? `${spiceLevel} spice` : null, ...chosenExtras.map((e) => e.label)]
      .filter(Boolean)
      .join(", ");
    toast.success("Added to cart", { description: `${product.name} — ${summary} × ${quantity}` });
  };

  const buyNow = () => {
    if (outOfStock) return;
    addToCart();
    router.push("/checkout");
  };

  const handleWishlist = () => {
    toggleWishlist(product.id);
    toast.success(wished ? "Removed from wishlist" : "Saved to wishlist", {
      description: product.name,
    });
  };

  return (
    <div className="pb-24 lg:pb-0">
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        {/* Gallery — hover to zoom into the dish */}
        <div className="min-w-0">
          <div className="group relative aspect-[3/4] w-full overflow-hidden rounded-2xl border border-line bg-card">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={imageIndex}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="absolute inset-0"
              >
                <Image
                  src={images[imageIndex]}
                  alt={`${product.name} — photo ${imageIndex + 1}`}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover transition-transform duration-500 ease-out group-hover:scale-110"
                  priority
                />
              </motion.div>
            </AnimatePresence>
            <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
              {product.isNew && <Badge variant="default">New</Badge>}
              {product.isBestSeller && <Badge variant="beige">Best Seller</Badge>}
              {discount !== null && <Badge variant="error">-{discount}%</Badge>}
            </div>
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Product photos">
              {images.map((src, i) => (
                <button
                  key={src + i}
                  type="button"
                  role="tab"
                  aria-selected={i === imageIndex}
                  aria-label={`View photo ${i + 1}`}
                  onClick={() => setImageIndex(i)}
                  className={cn(
                    "relative h-20 w-16 shrink-0 overflow-hidden rounded-md border bg-card transition",
                    i === imageIndex ? "border-accent ring-2 ring-ink ring-offset-1" : "border-line hover:border-accent",
                  )}
                >
                  <Image src={src} alt="" fill sizes="64px" className="object-cover" loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info + purchase */}
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            {product.category}
            {product.prepTimeMinutes ? ` · Ready in ~${product.prepTimeMinutes} min` : ""}
          </p>
          <h1 className="mt-2 font-display text-2xl font-bold leading-tight text-ink sm:text-3xl">
            {product.name}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <RatingStars rating={product.rating} />
            <span className="text-sm text-muted">
              {product.rating.toFixed(1)} · {product.reviewCount} {product.reviewCount === 1 ? "review" : "reviews"}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-2xl font-bold text-ink sm:text-3xl">{formatPrice(currentUnitPrice)}</span>
            {size === "Large" && (
              <span className="text-sm text-muted">
                (Regular {formatPrice(product.price)} + Large portion)
              </span>
            )}
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <>
                <span className="text-lg text-muted line-through">{formatPrice(product.compareAtPrice)}</span>
                {discount !== null && (
                  <Badge variant="error" className="text-xs">
                    Save {discount}%
                  </Badge>
                )}
              </>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <span className="text-muted">
              SKU: <span className="font-medium text-ink">{product.sku}</span>
            </span>
            {outOfStock ? (
              <span className="font-medium text-error">Out of Stock</span>
            ) : lowStock ? (
              <span className="font-medium text-error">Only {product.stock} left in stock</span>
            ) : (
              <span className="flex items-center gap-1 font-medium text-success">
                <Check className="h-4 w-4" aria-hidden /> In Stock
              </span>
            )}
          </div>

          <p className="mt-4 text-sm leading-relaxed text-ink/80 sm:text-base">{product.description}</p>

          {/* Portion selector */}
          {product.sizes.length > 0 && (
            <fieldset className="mt-6">
              <div className="mb-2 flex items-center justify-between">
                <legend className="text-sm font-semibold text-ink">
                  Portion: <span className="font-normal text-muted">{size}</span>
                </legend>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((s) => {
                  const active = size === s;
                  return (
                    <motion.button
                      key={s}
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      onClick={() => setSize(s)}
                      aria-pressed={active}
                      className={cn(
                        "relative min-h-10 min-w-11 overflow-hidden rounded-md border px-3 text-sm font-medium transition-colors",
                        active ? "border-accent text-black" : "border-line bg-card text-ink hover:border-accent",
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="portion-pill"
                          transition={{ duration: 0.3, ease: EASE_OUT }}
                          className="absolute inset-0 gradient-sun"
                        />
                      )}
                      <span className="relative">{s}</span>
                    </motion.button>
                  );
                })}
              </div>
            </fieldset>
          )}


          {/* Spice level */}
          {spiceLevels.length > 0 && (
            <fieldset className="mt-6">
              <div className="mb-2 flex items-center justify-between">
                <legend className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                  <Flame className="h-4 w-4 text-muted" aria-hidden />
                  Spice level: <span className="font-normal capitalize text-muted">{spiceLevel}</span>
                </legend>
              </div>
              <div className="flex flex-wrap gap-2">
                {spiceLevels.map((level) => {
                  const active = spiceLevel === level;
                  return (
                    <motion.button
                      key={level}
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      onClick={() => setSpiceLevel(level)}
                      aria-pressed={active}
                      className={cn(
                        "relative min-h-10 min-w-11 overflow-hidden rounded-md border px-3 text-sm font-medium capitalize transition-colors",
                        active ? "border-accent text-black" : "border-line bg-card text-ink hover:border-accent",
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="spice-pill"
                          transition={{ duration: 0.3, ease: EASE_OUT }}
                          className="absolute inset-0 gradient-sun"
                        />
                      )}
                      <span className="relative">{level}</span>
                    </motion.button>
                  );
                })}
              </div>
            </fieldset>
          )}

          {/* Extras */}
          {offeredExtras.length > 0 && (
            <fieldset className="mt-6">
              <legend className="mb-2 text-sm font-semibold text-ink">Make it yours</legend>
              <div className="space-y-2">
                {offeredExtras.map((extra) => {
                  const active = selectedExtraIds.includes(extra.id);
                  return (
                    <label
                      key={extra.id}
                      className={cn(
                        "flex cursor-pointer items-center justify-between rounded-md border px-3 py-2.5 text-sm transition",
                        active ? "border-accent bg-accent/10" : "border-line bg-card hover:border-accent",
                      )}
                    >
                      <span className="flex items-center gap-2 font-medium text-ink">
                        <input
                          type="checkbox"
                          checked={active}
                          onChange={() =>
                            setSelectedExtraIds((ids) =>
                              active ? ids.filter((id) => id !== extra.id) : [...ids, extra.id],
                            )
                          }
                          className="h-4 w-4 accent-[#F5B85B]"
                        />
                        {extra.label}
                      </span>
                      <span className="text-muted">+{formatPrice(extra.price)}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )}

          {product.prepTimeMinutes ? (
            <p className="mt-5 flex items-center gap-1.5 text-sm text-muted">
              <Clock className="h-4 w-4" aria-hidden />
              Ready in about {product.prepTimeMinutes} minutes
            </p>
          ) : null}

          {/* Quantity + actions */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="flex h-11 items-center rounded-md border border-line bg-card" role="group" aria-label="Quantity">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                aria-label="Decrease quantity"
                className="flex h-full w-11 items-center justify-center rounded-l-md transition hover:bg-paper disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-8 text-center text-sm font-semibold" aria-live="polite">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                disabled={quantity >= maxQty}
                aria-label="Increase quantity"
                className="flex h-full w-11 items-center justify-center rounded-r-md transition hover:bg-paper disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <Button
              type="button"
              size="lg"
              className="h-11 flex-1 sm:flex-none sm:px-8"
              disabled={outOfStock}
              onClick={addToCart}
            >
              <ShoppingBag className="h-4 w-4" />
              {outOfStock ? "Out of Stock" : "Add to Cart"}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-11 w-11"
              onClick={handleWishlist}
              aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
              aria-pressed={wished}
            >
              <Heart className={cn("h-5 w-5", wished && "fill-error text-error")} />
            </Button>
          </div>
          <Button
            type="button"
            variant="beige"
            size="lg"
            className="mt-3 h-11 w-full"
            disabled={outOfStock}
            onClick={buyNow}
          >
            <Zap className="h-4 w-4" />
            Buy Now
          </Button>

          {/* Trust badges */}
          <ul className="mt-6 grid grid-cols-1 gap-3 rounded-lg border border-line bg-card p-4 text-sm sm:grid-cols-3">
            <li className="flex items-start gap-2">
              <Truck className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden />
              <span>
                Fast delivery
                <span className="block text-xs text-muted">
                  {formatPrice(brand.delivery.insideDhaka)} inside Dhaka
                </span>
              </span>
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden />
              <span>
                Cash on Delivery
                <span className="block text-xs text-muted">Pay when it arrives</span>
              </span>
            </li>
            <li className="flex items-start gap-2">
              <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden />
              <span>
                Made fresh
                <span className="block text-xs text-muted">Cooked to order</span>
              </span>
            </li>
          </ul>

          {/* Accordions */}
          <div className="mt-6 divide-y divide-line rounded-lg border border-line bg-card">
            <details className="group px-4 py-3" open>
              <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-ink">
                Description
                <ChevronDown className="h-4 w-4 text-muted transition-transform group-open:rotate-180" />
              </summary>
              <p className="pt-3 text-sm leading-relaxed text-ink/80">{product.description}</p>
            </details>
            <details className="group px-4 py-3">
              <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-ink">
                Serving &amp; Care
                <ChevronDown className="h-4 w-4 text-muted transition-transform group-open:rotate-180" />
              </summary>
              <div className="space-y-2 pt-3 text-sm leading-relaxed text-ink/80">
                <p>{product.careInstructions ?? "Best enjoyed fresh and hot."}</p>
              </div>
            </details>
            <details className="group px-4 py-3">
              <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-ink">
                Shipping
                <ChevronDown className="h-4 w-4 text-muted transition-transform group-open:rotate-180" />
              </summary>
              <p className="pt-3 text-sm leading-relaxed text-ink/80">
                Delivery inside Dhaka costs {formatPrice(brand.delivery.insideDhaka)} (30–60 min); outside Dhaka{" "}
                {formatPrice(brand.delivery.outsideDhaka)}. Orders over{" "}
                {formatPrice(brand.delivery.freeShippingThreshold)} get free delivery.
              </p>
            </details>
            <details className="group px-4 py-3">
              <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-ink">
                Made Right, Or Remade
                <ChevronDown className="h-4 w-4 text-muted transition-transform group-open:rotate-180" />
              </summary>
              <p className="pt-3 text-sm leading-relaxed text-ink/80">
                Wrong order or a problem with your food? Tell us and we will make it right.
              </p>
            </details>
          </div>
        </div>
      </div>

      {/* Sticky mobile Add to Cart bar — live total (unit price × qty).
          The page itself reserves bottom padding (see [slug]/page.tsx)
          so this fixed bar never covers reviews or other content. */}
      <motion.div
        initial={{ y: 80 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.45, ease: EASE_OUT, delay: 0.2 }}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/95 px-4 py-3 shadow-lift backdrop-blur lg:hidden"
      >
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-ink">{product.name}</p>
            <p className="text-base font-bold text-ink">
              <RollingNumber value={formatPrice(currentUnitPrice * quantity)} />
              {quantity > 1 && (
                <span className="ml-1.5 text-xs font-normal text-muted">
                  ({formatPrice(currentUnitPrice)} × {quantity})
                </span>
              )}
            </p>
          </div>
          <motion.div whileTap={{ scale: 0.95 }}>
            <Button type="button" disabled={outOfStock} onClick={addToCart} className="shrink-0">
              <ShoppingBag className="h-4 w-4" />
              {outOfStock ? "Out of Stock" : "Add to Cart"}
            </Button>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, ShoppingBag, Sparkles } from "lucide-react";
import { toast } from "sonner";
import type { Product } from "@/lib/types";
import { useCartStore } from "@/lib/stores";
import { defaultSpiceLevel, unitPrice } from "@/lib/food-pricing";
import { formatPrice } from "@/lib/format";
import { RatingStars } from "@/components/store/rating-stars";
import { Button } from "@/components/ui/button";
import { EASE_OUT } from "@/components/store/motion-kit";
import { cn } from "@/lib/utils";

/**
 * 3D coverflow showcase of the Chef's Special dishes: the active
 * card faces you, neighbours rotate away in 3D. Auto-advances,
 * pauses on hover. Pure CSS 3D + Framer Motion — no WebGL.
 */
export function ChefShowcase({ products }: { products: Product[] }) {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = products.length;
  const addItem = useCartStore((s) => s.addItem);

  const go = useCallback(
    (dir: 1 | -1) => setIndex((i) => (i + dir + count) % count),
    [count],
  );

  useEffect(() => {
    if (reduce || paused || count <= 1) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % count), 4500);
    return () => clearInterval(t);
  }, [paused, count, reduce]);

  if (count === 0) return null;
  const active = products[index];

  const quickAdd = (p: Product) => {
    const portion = p.sizes[0] ?? "Regular";
    addItem({
      productId: p.id,
      slug: p.slug,
      name: p.name,
      image: p.images[0] ?? "",
      price: unitPrice(p, portion, []),
      size: portion,
      ...(defaultSpiceLevel(p) ? { spiceLevel: defaultSpiceLevel(p) } : {}),
      extras: [],
      quantity: 1,
    });
    toast.success("Added to cart", { description: p.name });
  };

  /** Offset of a card from the active one, wrapped to [-2..2]. */
  const offsetOf = (i: number) => {
    let d = i - index;
    if (d > count / 2) d -= count;
    if (d < -count / 2) d += count;
    return d;
  };

  return (
    <div
      className="relative"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* 3D stage */}
      <div className="perspective-1200 relative mx-auto flex h-[420px] items-center justify-center sm:h-[460px]">
        {products.map((p, i) => {
          const off = offsetOf(i);
          const abs = Math.abs(off);
          if (abs > 2) return null;
          const isActive = off === 0;
          return (
            <motion.div
              key={p.id}
              className="absolute w-[260px] sm:w-[300px]"
              style={{ zIndex: 10 - abs, transformStyle: "preserve-3d" }}
              initial={false}
              animate={
                reduce
                  ? { opacity: isActive ? 1 : 0.35, x: off * 140, scale: isActive ? 1 : 0.86 }
                  : {
                      opacity: isActive ? 1 : 0.4,
                      x: off * 150,
                      scale: isActive ? 1 : 0.84,
                      rotateY: off * -38,
                      z: -abs * 130,
                    }
              }
              transition={{ duration: 0.55, ease: EASE_OUT }}
            >
              <article
                className={cn(
                  "overflow-hidden rounded-2xl border bg-card shadow-lift",
                  isActive ? "border-accent/50" : "border-line",
                )}
              >
                <Link href={`/products/${p.slug}`} className="relative block aspect-[4/3] overflow-hidden" tabIndex={isActive ? 0 : -1} aria-label={p.name}>
                  <Image
                    src={p.images[0] ?? "/foods/classic-burger.jpg"}
                    alt={p.name}
                    fill
                    sizes="300px"
                    className="object-cover"
                    loading="lazy"
                  />
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold text-black">
                    <Sparkles className="h-3 w-3" aria-hidden /> Chef&apos;s Special
                  </span>
                </Link>
                <div className="p-4">
                  <h3 className="truncate text-base font-semibold text-ink">{p.name}</h3>
                  <div className="mt-1 flex items-center gap-1.5">
                    <RatingStars rating={p.rating} />
                    <span className="text-xs text-muted">
                      {p.rating.toFixed(1)} ({p.reviewCount})
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="text-lg font-bold text-ink">{formatPrice(p.price)}</span>
                    <Button size="sm" onClick={() => quickAdd(p)} disabled={p.stock <= 0}>
                      <ShoppingBag className="h-4 w-4" /> Quick Add
                    </Button>
                  </div>
                </div>
              </article>
            </motion.div>
          );
        })}
      </div>

      {/* Controls */}
      <div className="mt-2 flex items-center justify-center gap-4">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="rounded-full"
          onClick={() => go(-1)}
          aria-label="Previous dish"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <div className="flex items-center gap-1.5" role="tablist" aria-label="Chef's Special dishes">
          {products.map((p, i) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Show ${p.name}`}
              onClick={() => setIndex(i)}
              className={cn(
                "h-2 rounded-full transition-all",
                i === index ? "w-7 bg-accent" : "w-2 bg-line hover:bg-muted",
              )}
            />
          ))}
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="rounded-full"
          onClick={() => go(1)}
          aria-label="Next dish"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Active dish caption (screen-reader friendly summary). */}
      <AnimatePresence mode="wait">
        <motion.p
          key={active.id}
          initial={reduce ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.3 }}
          className="mt-3 text-center text-sm text-muted"
        >
          {active.description.slice(0, 120)}
          {active.description.length > 120 ? "…" : ""}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}

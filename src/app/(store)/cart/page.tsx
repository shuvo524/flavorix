"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlertTriangle, ArrowRight, Heart, Minus, Plus, ShoppingBag, Tag, Trash2, Truck } from "lucide-react";
import { toast } from "sonner";
import type { CartItem, DeliveryZone, FoodExtra, SpiceLevel } from "@/lib/types";
import { useCartStore, useWishlistStore, extrasKeyOf } from "@/lib/stores";
import { cartLineKey, customisationSummary } from "@/lib/food-pricing";
import { formatPrice } from "@/lib/format";
import { deliveryChargeFor } from "@/lib/orders";
import { brand } from "@/config/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/label-badge";
import { useMounted } from "@/components/store/use-mounted";
import { EASE_OUT, RollingNumber } from "@/components/store/motion-kit";

interface ValidatedItem {
  productId: string;
  size: string;
  spiceLevel?: SpiceLevel;
  extras?: FoodExtra[];
  price?: number;
  stock?: number;
  available?: boolean;
}

interface CartValidateResponse {
  valid?: boolean;
  items?: ValidatedItem[];
  subtotal?: number;
}

interface CouponResponse {
  valid?: boolean;
  discount?: number;
  message?: string;
  error?: string;
}

const keyOf = (i: CartItem) => cartLineKey(i.productId, i.size, i.spiceLevel, i.extras);

export default function CartPage() {
  const mounted = useMounted();
  const reduceMotion = useReducedMotion();
  const items = useCartStore((s) => s.items);
  const removeItem = useCartStore((s) => s.removeItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const toggleWishlist = useWishlistStore((s) => s.toggle);

  const [zone, setZone] = useState<DeliveryZone>("inside-dhaka");
  const [couponCode, setCouponCode] = useState("");
  const [coupon, setCoupon] = useState<{ code: string; discount: number } | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponApplying, setCouponApplying] = useState(false);
  const [validatedPrices, setValidatedPrices] = useState<Record<string, number>>({});
  const [unavailable, setUnavailable] = useState<string[]>([]);
  const [priceChanged, setPriceChanged] = useState(false);
  const [validating, setValidating] = useState(false);
  /** itemsKey the validation state above belongs to — stale results are ignored. */
  const [validatedKey, setValidatedKey] = useState("");
  const validatedForRef = useRef<string>("");

  const itemsKey = useMemo(
    () => items.map((i) => `${keyOf(i)}:${i.quantity}:${i.price}`).join("|"),
    [items],
  );

  // Server-verify prices + stock whenever the cart contents change.
  // All state updates happen inside the async callback, never
  // synchronously in the effect body.
  useEffect(() => {
    if (!mounted || items.length === 0) return;
    if (validatedForRef.current === itemsKey) return;
    validatedForRef.current = itemsKey;
    let cancelled = false;
    const run = async () => {
      setValidating(true);
      try {
        const res = await fetch("/api/cart/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: items.map((i) => ({
              productId: i.productId,
              size: i.size,
              ...(i.spiceLevel ? { spiceLevel: i.spiceLevel } : {}),
              extras: (i.extras ?? []).map((e) => e.id),
              quantity: i.quantity,
            })),
          }),
        });
        if (!res.ok) return; // Validation unavailable — keep local prices.
        const data = (await res.json()) as CartValidateResponse;
        if (cancelled || !Array.isArray(data.items)) return;
        const prices: Record<string, number> = {};
        const gone: string[] = [];
        let changed = false;
        for (const v of data.items) {
          const key = cartLineKey(v.productId, v.size, v.spiceLevel, v.extras);
          const local = items.find((i) => keyOf(i) === key);
          if (v.available === false) gone.push(key);
          if (typeof v.price === "number") {
            prices[key] = v.price;
            if (local && local.price !== v.price) changed = true;
          }
        }
        setValidatedPrices(prices);
        setUnavailable(gone);
        setPriceChanged(changed);
        setValidatedKey(itemsKey);
      } catch {
        // Network error — cart still works with local prices.
      } finally {
        if (!cancelled) setValidating(false);
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [mounted, items, itemsKey]);

  // Only trust validation results that belong to the current cart.
  const validationCurrent = validatedKey === itemsKey;
  const priceOf = (item: CartItem) =>
    validationCurrent ? (validatedPrices[keyOf(item)] ?? item.price) : item.price;
  const currentUnavailable = validationCurrent ? unavailable : [];
  const currentPriceChanged = validationCurrent && priceChanged;

  const subtotal = items.reduce((n, i) => n + priceOf(i) * i.quantity, 0);
  const discount = coupon ? Math.min(coupon.discount, subtotal) : 0;
  const delivery = items.length === 0 ? 0 : deliveryChargeFor(zone, subtotal - discount);
  const total = Math.max(0, subtotal - discount + delivery);
  const freeThreshold = brand.delivery.freeShippingThreshold;
  const awayFromFree = Math.max(0, freeThreshold - (subtotal - discount));
  const freeProgress = Math.min(100, ((subtotal - discount) / freeThreshold) * 100);

  const applyCoupon = async () => {
    const code = couponCode.trim().toUpperCase();
    if (!code) return;
    setCouponApplying(true);
    setCouponError(null);
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, subtotal }),
      });
      const data = (await res.json().catch(() => ({}))) as CouponResponse;
      if (!res.ok || !data.valid || typeof data.discount !== "number") {
        setCouponError(data.message ?? data.error ?? "This coupon is not valid for your cart.");
        setCoupon(null);
        return;
      }
      setCoupon({ code, discount: data.discount });
      toast.success(`Coupon ${code} applied`, { description: `You save ${formatPrice(data.discount)}.` });
    } catch {
      setCouponError("Could not check the coupon right now. Please try again.");
    } finally {
      setCouponApplying(false);
    }
  };

  const saveForLater = (item: CartItem) => {
    toggleWishlist(item.productId);
    removeItem(item.productId, item.size, item.spiceLevel, extrasKeyOf(item));
    toast.success("Saved for later", { description: `${item.name} moved to your wishlist.` });
  };

  if (!mounted) {
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10" aria-label="Loading cart">
        <Skeleton className="h-9 w-48" />
        <div className="mt-8 space-y-4">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="flex gap-4">
              <Skeleton className="h-24 w-20 shrink-0" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-7xl flex-col items-center px-4 py-16 text-center sm:px-6 sm:py-24">
        <ShoppingBag className="h-14 w-14 text-muted" aria-hidden />
        <h1 className="mt-5 font-display text-2xl font-bold text-ink sm:text-3xl">Your cart is empty</h1>
        <p className="mt-2 max-w-sm text-sm text-muted sm:text-base">
          Looks like you haven&apos;t added anything yet. Browse the collection and find something you love.
        </p>
        <Button size="lg" asChild className="mt-7">
          <Link href="/products">
            Continue Shopping <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="font-display text-3xl font-bold text-ink">Shopping Cart</h1>
      <p className="mt-1 text-sm text-muted" role="status">
        {items.reduce((n, i) => n + i.quantity, 0)} {items.length === 1 ? "item" : "items"} in your cart
      </p>

      {(currentPriceChanged || currentUnavailable.length > 0) && (
        <div role="alert" className="mt-5 flex items-start gap-2.5 rounded-lg border border-beige bg-beige/30 px-4 py-3 text-sm text-ink">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <p>
            {currentPriceChanged && "Some prices changed since you added them — the corrected prices are shown below. "}
            {currentUnavailable.length > 0 &&
              "Some items are no longer available with the selected portion or extras — please remove them before checkout."}
          </p>
        </div>
      )}

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_360px]">
        {/* Line items — animated in/out, layout shifts on remove */}
        <motion.ul layout className="divide-y divide-line rounded-lg border border-line bg-card">
          <AnimatePresence initial={false}>
          {items.map((item) => {
            const key = keyOf(item);
            const isUnavailable = currentUnavailable.includes(key);
            const corrected = priceOf(item) !== item.price;
            return (
              <motion.li
                key={key}
                layout
                initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, x: -40 }}
                transition={{ duration: 0.3, ease: EASE_OUT }}
                className="flex gap-3 p-4 sm:gap-4 sm:p-5"
              >
                <Link href={`/products/${item.slug}`} className="relative h-24 w-20 shrink-0 overflow-hidden rounded-md bg-paper sm:h-28 sm:w-24">
                  {item.image && (
                    <Image src={item.image} alt={item.name} fill sizes="96px" className="object-cover" />
                  )}
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/products/${item.slug}`} className="min-w-0">
                      <h2 className="truncate text-sm font-semibold text-ink hover:underline sm:text-base">
                        {item.name}
                      </h2>
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeItem(item.productId, item.size, item.spiceLevel, extrasKeyOf(item))}
                      aria-label={`Remove ${item.name} from cart`}
                      className="shrink-0 rounded p-1 text-muted transition hover:text-error"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-0.5 text-xs text-muted sm:text-sm">
                    {customisationSummary(item)}
                  </p>
                  {isUnavailable && (
                    <p className="mt-1 text-xs font-medium text-error">No longer available — please remove.</p>
                  )}
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-3">
                    <div className="flex h-9 items-center rounded-md border border-line" role="group" aria-label={`Quantity for ${item.name}`}>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.productId, item.size, item.spiceLevel, extrasKeyOf(item), item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="flex h-full w-9 items-center justify-center rounded-l-md transition hover:bg-paper"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-8 text-center text-sm font-semibold" aria-live="polite">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.productId, item.size, item.spiceLevel, extrasKeyOf(item), item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="flex h-full w-9 items-center justify-center rounded-r-md transition hover:bg-paper"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-ink sm:text-base">
                        {formatPrice(priceOf(item) * item.quantity)}
                      </p>
                      {corrected && (
                        <p className="text-xs text-muted">
                          was <span className="line-through">{formatPrice(item.price * item.quantity)}</span>
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => saveForLater(item)}
                    className="mt-2 flex w-fit items-center gap-1 text-xs font-medium text-muted transition hover:text-ink"
                  >
                    <Heart className="h-3.5 w-3.5" aria-hidden /> Save for later
                  </button>
                </div>
              </motion.li>
            );
          })}
          </AnimatePresence>
        </motion.ul>

        {/* Summary */}
        <aside className="h-fit rounded-lg border border-line bg-card p-5 lg:sticky lg:top-24" aria-label="Order summary">
          <h2 className="text-lg font-semibold text-ink">Order Summary</h2>

          {/* Free shipping progress */}
          <div className="mt-4 rounded-md bg-paper p-3">
            <p className="flex items-center gap-1.5 text-xs font-medium text-ink">
              <Truck className="h-4 w-4" aria-hidden />
              {awayFromFree > 0 ? (
                <>Add {formatPrice(awayFromFree)} more for FREE shipping</>
              ) : (
                <>You&apos;ve unlocked FREE shipping!</>
              )}
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={Math.round(freeProgress)} aria-valuemin={0} aria-valuemax={100} aria-label="Progress to free shipping">
              <motion.div
                className="h-full rounded-full bg-accent"
                initial={false}
                animate={{ width: `${freeProgress}%` }}
                transition={{ duration: 0.5, ease: EASE_OUT }}
              />
            </div>
          </div>

          {/* Delivery zone */}
          <fieldset className="mt-5">
            <legend className="mb-2 text-sm font-semibold text-ink">Delivery zone</legend>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Delivery zone">
              {(
                [
                  { value: "inside-dhaka", label: "Inside Dhaka", charge: brand.delivery.insideDhaka },
                  { value: "outside-dhaka", label: "Outside Dhaka", charge: brand.delivery.outsideDhaka },
                ] as const
              ).map((z) => (
                <button
                  key={z.value}
                  type="button"
                  role="radio"
                  aria-checked={zone === z.value}
                  onClick={() => setZone(z.value)}
                  className={`rounded-md border px-3 py-2.5 text-left text-sm transition ${
                    zone === z.value ? "border-accent bg-paper font-semibold" : "border-line hover:border-accent"
                  }`}
                >
                  {z.label}
                  <span className="block text-xs font-normal text-muted">{formatPrice(z.charge)}</span>
                </button>
              ))}
            </div>
          </fieldset>

          {/* Coupon */}
          <div className="mt-5">
            <label htmlFor="coupon-code" className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-ink">
              <Tag className="h-4 w-4" aria-hidden /> Coupon code
            </label>
            {coupon ? (
              <div className="flex items-center justify-between rounded-md border border-success/40 bg-success/10 px-3 py-2.5">
                <p className="text-sm font-medium text-success">
                  {coupon.code} — {formatPrice(coupon.discount)} off
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCoupon(null);
                    setCouponCode("");
                  }}
                  className="text-xs font-medium text-muted underline hover:text-ink"
                >
                  Remove
                </button>
              </div>
            ) : (
              <>
                <div className="flex gap-2">
                  <Input
                    id="coupon-code"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="e.g. WELCOME10"
                    className="h-10 uppercase"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        applyCoupon();
                      }
                    }}
                  />
                  <Button type="button" variant="outline" onClick={applyCoupon} disabled={couponApplying || !couponCode.trim()}>
                    {couponApplying ? "Checking…" : "Apply"}
                  </Button>
                </div>
                {couponError && (
                  <p role="alert" className="mt-2 text-xs text-error">
                    {couponError}
                  </p>
                )}
              </>
            )}
          </div>

          {/* Totals */}
          <dl className="mt-6 space-y-2.5 border-t border-line pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Subtotal</dt>
              <dd className="font-medium text-ink">{formatPrice(subtotal)}</dd>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-success">
                <dt>Coupon discount</dt>
                <dd className="font-medium">−{formatPrice(discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-muted">Delivery</dt>
              <dd className="font-medium text-ink">
                {delivery === 0 ? "FREE" : formatPrice(delivery)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-line pt-3 text-base font-bold text-ink">
              <dt>Total</dt>
              <dd>
                <RollingNumber value={formatPrice(total)} />
              </dd>
            </div>
          </dl>
          {validating && <p className="mt-2 text-xs text-muted">Verifying prices with the server…</p>}

          {currentUnavailable.length > 0 ? (
            <Button size="lg" disabled className="mt-6 w-full">
              Proceed to Checkout <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button size="lg" asChild className="mt-6 w-full">
              <Link href="/checkout">
                Proceed to Checkout <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          )}
          <Button variant="outline" asChild className="mt-2 w-full">
            <Link href="/products">Continue Shopping</Link>
          </Button>
          <p className="mt-3 text-center text-xs text-muted">
            Prices and stock are verified again at checkout.
          </p>
        </aside>
      </div>
    </div>
  );
}

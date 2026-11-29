"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { motion, useReducedMotion } from "framer-motion";
import { Copy, Loader2, Lock, Tag, Trash2 } from "lucide-react";
import { useCartStore, extrasKeyOf } from "@/lib/stores";
import { cartLineKey, customisationSummary } from "@/lib/food-pricing";
import { useSession } from "@/lib/auth-client";
import { checkoutSchema, type CheckoutFormValues } from "@/lib/validations";
import { deliveryChargeFor, PAYMENT_METHOD_LABELS } from "@/lib/orders";
import { formatPrice } from "@/lib/format";
import { brand } from "@/config/brand";
import type { FoodExtra, PaymentMethod, SpiceLevel } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label-badge";
import { Skeleton } from "@/components/ui/label-badge";
import { EASE_OUT, RollingNumber } from "@/components/store/motion-kit";

/** One item as returned by POST /api/cart/validate. */
interface ValidatedCartItem {
  productId: string;
  name: string;
  price: number;
  stock: number;
  available: boolean;
  size: string;
  spiceLevel?: string;
  extras?: { id: string }[];
}

const PAYMENT_OPTIONS: { value: PaymentMethod; label: string; hint: string }[] = [
  { value: "cod", label: "Cash on Delivery", hint: "Pay in cash when your order arrives." },
  { value: "bkash", label: "bKash", hint: `Send money to ${brand.payments.bkashNumber} from your bKash app, then enter the TrxID below.` },
  { value: "nagad", label: "Nagad", hint: `Send money to ${brand.payments.nagadNumber} from your Nagad app, then enter the TrxID below.` },
  {
    value: "card",
    label: "Card Payment",
    hint: "You will be redirected to SSLCommerz to pay securely by card.",
  },
];

export default function CheckoutPage() {
  const reduceMotion = useReducedMotion();
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const removeItem = useCartStore((s) => s.removeItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const clearCart = useCartStore((s) => s.clear);
  const { data: session } = useSession();

  const [submitting, setSubmitting] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState<{ code: string; discount: number } | null>(null);
  const [couponError, setCouponError] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);

  // Wait for the persisted cart to hydrate before trusting `items` —
  // otherwise a returning customer with a saved cart would be bounced
  // to /cart on first render while items is still [].
  const hydrated = useSyncExternalStore(
    (onStoreChange) => useCartStore.persist.onFinishHydration(onStoreChange),
    () => useCartStore.persist.hasHydrated(),
    () => false,
  );

  const form = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      district: "",
      area: "",
      address: "",
      postalCode: "",
      deliveryZone: "inside-dhaka",
      paymentMethod: "cod",
      transactionId: "",
      couponCode: "",
    },
  });

  // Prefill customer info for signed-in users.
  useEffect(() => {
    if (!session?.user) return;
    const user = session.user as typeof session.user & { phone?: string };
    if (user.name) form.setValue("fullName", user.name);
    if (user.email) form.setValue("email", user.email);
    if (user.phone) form.setValue("phone", user.phone);
  }, [session, form]);

  const cartSubtotal = useMemo(
    () => items.reduce((sum, i) => sum + i.price * i.quantity, 0),
    [items],
  );

  const deliveryZone = useWatch({ control: form.control, name: "deliveryZone" });
  const paymentMethod = useWatch({ control: form.control, name: "paymentMethod" });
  const deliveryCharge = deliveryChargeFor(deliveryZone, cartSubtotal);
  const discount = coupon?.discount ?? 0;
  const total = Math.max(0, cartSubtotal - discount + deliveryCharge);

  // Empty cart -> back to the cart page (only after hydration, so a
  // persisted cart is not mistaken for an empty one).
  useEffect(() => {
    if (hydrated && items.length === 0) router.replace("/cart");
  }, [hydrated, items.length, router]);

  async function applyCoupon() {
    const code = couponInput.trim();
    if (!code) return;
    setCouponLoading(true);
    setCouponError("");
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, subtotal: cartSubtotal }),
      });
      const data = (await res.json()) as { valid: boolean; discount?: number; code?: string; message?: string };
      if (data.valid && data.discount !== undefined && data.code) {
        setCoupon({ code: data.code, discount: data.discount });
        toast.success(`Coupon ${data.code} applied.`);
      } else {
        setCoupon(null);
        setCouponError(data.message ?? "Invalid coupon code.");
      }
    } catch {
      setCouponError("Could not check the coupon. Please try again.");
    } finally {
      setCouponLoading(false);
    }
  }

  /** Bring the local cart in line with the server's validation result:
   *  drop unavailable items, clamp quantities to stock, fix prices.
   *  (The cart store has no price-update action, so a price fix is a
   *  remove + re-add with the corrected price.) */
  function syncCartFromValidation(validated: ValidatedCartItem[]) {
    for (const v of validated) {
      const key = cartLineKey(
        v.productId,
        v.size,
        v.spiceLevel as SpiceLevel | undefined,
        v.extras as FoodExtra[] | undefined,
      );
      const current = items.find(
        (i) => cartLineKey(i.productId, i.size, i.spiceLevel, i.extras) === key,
      );
      if (!current) continue;
      if (!v.available) {
        removeItem(current.productId, current.size, current.spiceLevel, extrasKeyOf(current));
        continue;
      }
      if (v.stock < current.quantity) {
        updateQuantity(current.productId, current.size, current.spiceLevel, extrasKeyOf(current), v.stock);
        continue;
      }
      if (v.price !== current.price) {
        removeItem(current.productId, current.size, current.spiceLevel, extrasKeyOf(current));
        addItem({ ...current, price: v.price });
      }
    }
  }

  async function onSubmit(values: CheckoutFormValues) {
    setSubmitting(true);
    try {
      // 1. Re-validate price + stock server-side before ordering.
      const validateRes = await fetch("/api/cart/validate", {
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
      const validation = (await validateRes.json()) as {
        valid: boolean;
        items: ValidatedCartItem[];
        issues?: string[];
      };
      const priceChanged = validation.items.some((v) => {
        const key = cartLineKey(
          v.productId,
          v.size,
          v.spiceLevel as SpiceLevel | undefined,
          v.extras as FoodExtra[] | undefined,
        );
        const current = items.find(
          (i) => cartLineKey(i.productId, i.size, i.spiceLevel, i.extras) === key,
        );
        return current && v.available && v.price !== current.price;
      });
      if (!validateRes.ok || !validation.valid || priceChanged) {
        if (validation.items) syncCartFromValidation(validation.items);
        toast.warning(
          validation.issues?.[0] ??
            "Prices or availability changed — your cart has been updated. Please review and try again.",
        );
        return;
      }

      // 2. Create the order (the server re-validates everything again).
      const orderRes = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          couponCode: coupon?.code,
          items: items.map((i) => ({
            productId: i.productId,
            size: i.size,
            ...(i.spiceLevel ? { spiceLevel: i.spiceLevel } : {}),
            extras: (i.extras ?? []).map((e) => e.id),
            quantity: i.quantity,
          })),
        }),
      });
      const orderData = (await orderRes.json()) as {
        needsPayment?: boolean;
        orderId?: string;
        orderNumber?: string;
        error?: string;
      };
      if (!orderRes.ok || !orderData.orderNumber) {
        toast.error(orderData.error ?? "Could not place your order. Please try again.");
        return;
      }

      // 3a. Card: hand off to SSLCommerz.
      if (orderData.needsPayment) {
        try {
          const payRes = await fetch("/api/payment/sslcommerz/init", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ orderId: orderData.orderId }),
          });
          const payData = (await payRes.json()) as {
            url?: string;
            gatewayUrl?: string;
            redirectUrl?: string;
            error?: string;
          };
          const gatewayUrl = payData.url ?? payData.gatewayUrl ?? payData.redirectUrl;
          if (!payRes.ok || !gatewayUrl) {
            throw new Error(payData.error ?? "Payment could not be started.");
          }
          clearCart();
          // Hard navigation to the external payment gateway.
          window.location.assign(gatewayUrl);
        } catch {
          // The order exists and stays pending — the customer can still
          // pay later or contact support; never re-submit the order.
          toast.error(
            "Payment could not be started, but your order is saved as pending. Please contact us to complete payment.",
          );
          clearCart();
          router.push(`/checkout/success?order=${orderData.orderNumber}`);
        }
        return;
      }

      // 3b. COD / bKash / Nagad: done.
      clearCart();
      router.push(`/checkout/success?order=${orderData.orderNumber}`);
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!hydrated) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-10">
        <Skeleton className="h-8 w-48" />
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
          <Skeleton className="h-96 w-full" />
          <Skeleton className="h-96 w-full" />
        </div>
      </div>
    );
  }
  if (items.length === 0) return null;

  const errors = form.formState.errors;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-10">
      <h1 className="font-display text-2xl font-semibold sm:text-3xl">Checkout</h1>
      <p className="mt-1 text-sm text-muted">
        {session?.user ? (
          <>Checking out as {session.user.email}.</>
        ) : (
          <>
            Guest checkout — no account needed.{" "}
            <Link href="/login?redirect=/checkout" className="font-medium text-ink underline underline-offset-2">
              Sign in
            </Link>{" "}
            to track this order in your account.
          </>
        )}
      </p>

      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_380px]">
          <motion.div
            className="space-y-6"
            initial={reduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE_OUT }}
          >
            {/* 1 — Customer information */}
            <section className="rounded-lg border border-line bg-card p-5 sm:p-6">
              <h2 className="text-base font-semibold">1. Customer information</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="fullName">Full name</Label>
                  <Input id="fullName" autoComplete="name" placeholder="Your full name" {...form.register("fullName")} />
                  {errors.fullName && <p className="text-xs text-error">{errors.fullName.message}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" {...form.register("email")} />
                  {errors.email && <p className="text-xs text-error">{errors.email.message}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="phone">Phone</Label>
                  <Input id="phone" type="tel" autoComplete="tel" placeholder="01XXXXXXXXX" {...form.register("phone")} />
                  {errors.phone && <p className="text-xs text-error">{errors.phone.message}</p>}
                </div>
              </div>
            </section>

            {/* 2 — Shipping address */}
            <section className="rounded-lg border border-line bg-card p-5 sm:p-6">
              <h2 className="text-base font-semibold">2. Shipping address</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="district">District</Label>
                  <Input id="district" autoComplete="address-level1" placeholder="Dhaka" {...form.register("district")} />
                  {errors.district && <p className="text-xs text-error">{errors.district.message}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="area">Area / Thana</Label>
                  <Input id="area" autoComplete="address-level2" placeholder="Mirpur" {...form.register("area")} />
                  {errors.area && <p className="text-xs text-error">{errors.area.message}</p>}
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="address">Full address</Label>
                  <Textarea id="address" autoComplete="street-address" placeholder="House, road, landmark" {...form.register("address")} />
                  {errors.address && <p className="text-xs text-error">{errors.address.message}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="postalCode">Postal code (optional)</Label>
                  <Input id="postalCode" autoComplete="postal-code" placeholder="1216" {...form.register("postalCode")} />
                  {errors.postalCode && <p className="text-xs text-error">{errors.postalCode.message}</p>}
                </div>
              </div>
            </section>

            {/* 3 — Delivery method */}
            <section className="rounded-lg border border-line bg-card p-5 sm:p-6">
              <h2 className="text-base font-semibold">3. Delivery method</h2>
              <div className="mt-4 space-y-3" role="radiogroup" aria-label="Delivery method">
                {(
                  [
                    { value: "inside-dhaka", label: "Inside Dhaka", charge: brand.delivery.insideDhaka },
                    { value: "outside-dhaka", label: "Outside Dhaka", charge: brand.delivery.outsideDhaka },
                  ] as const
                ).map((option) => (
                  <label
                    key={option.value}
                    className={`flex cursor-pointer items-center justify-between gap-3 rounded-md border px-4 py-3 text-sm ${
                      deliveryZone === option.value ? "border-accent bg-paper" : "border-line"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <input
                        type="radio"
                        value={option.value}
                        {...form.register("deliveryZone")}
                        className="h-4 w-4 accent-black"
                      />
                      {option.label}
                    </span>
                    <span className="font-medium">{formatPrice(option.charge)}</span>
                  </label>
                ))}
              </div>
              <p className="mt-3 text-xs text-muted">
                Free delivery on orders over {formatPrice(brand.delivery.freeShippingThreshold)}.
              </p>
            </section>

            {/* 4 — Payment method */}
            <section className="rounded-lg border border-line bg-card p-5 sm:p-6">
              <h2 className="text-base font-semibold">4. Payment method</h2>
              <div className="mt-4 space-y-3" role="radiogroup" aria-label="Payment method">
                {PAYMENT_OPTIONS.map((option) => (
                  <label
                    key={option.value}
                    className={`block cursor-pointer rounded-md border px-4 py-3 ${
                      paymentMethod === option.value ? "border-accent bg-paper" : "border-line"
                    }`}
                  >
                    <span className="flex items-center gap-3 text-sm font-medium">
                      <input
                        type="radio"
                        value={option.value}
                        {...form.register("paymentMethod")}
                        className="h-4 w-4 accent-black"
                      />
                      {PAYMENT_METHOD_LABELS[option.value]}
                    </span>
                    <span className="mt-1 block pl-7 text-xs text-muted">{option.hint}</span>
                  </label>
                ))}
              </div>

              {(paymentMethod === "bkash" || paymentMethod === "nagad") && (
                <div className="mt-4 space-y-1.5">
                  <div className="rounded-md border border-line bg-paper px-4 py-3">
                    <p className="text-xs text-muted">
                      Send {formatPrice(total)} to this{" "}
                      {paymentMethod === "bkash" ? "bKash" : "Nagad"} number (Send Money):
                    </p>
                    <p className="mt-1 flex items-center justify-between gap-2">
                      <span className="font-mono text-base font-semibold tracking-wide">
                        {paymentMethod === "bkash"
                          ? brand.payments.bkashNumber
                          : brand.payments.nagadNumber}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const number =
                            paymentMethod === "bkash"
                              ? brand.payments.bkashNumber
                              : brand.payments.nagadNumber;
                          void navigator.clipboard.writeText(number.replace(/-/g, "")).then(
                            () => toast.success("Number copied"),
                            () => toast.error("Could not copy the number"),
                          );
                        }}
                      >
                        <Copy /> Copy
                      </Button>
                    </p>
                  </div>
                  <Label htmlFor="transactionId">
                    {paymentMethod === "bkash" ? "bKash" : "Nagad"} Transaction ID (TrxID)
                  </Label>
                  <Input
                    id="transactionId"
                    placeholder="e.g. 9AB12C34DE"
                    autoComplete="off"
                    {...form.register("transactionId")}
                  />
                  {errors.transactionId && (
                    <p className="text-xs text-error">{errors.transactionId.message}</p>
                  )}
                  <p className="text-xs text-muted">
                    Send the full order total first, then paste the TrxID from your{" "}
                    {paymentMethod === "bkash" ? "bKash" : "Nagad"} app here.
                  </p>
                </div>
              )}
              {errors.paymentMethod && (
                <p className="mt-2 text-xs text-error">{errors.paymentMethod.message}</p>
              )}
            </section>
          </motion.div>

          {/* Order summary */}
          <motion.aside
            className="rounded-lg border border-line bg-card p-5 sm:p-6 lg:sticky lg:top-4"
            initial={reduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.12, ease: EASE_OUT }}
          >
            <h2 className="text-base font-semibold">Order summary</h2>
            <ul className="mt-4 space-y-4">
              {items.map((item) => (
                <li key={cartLineKey(item.productId, item.size, item.spiceLevel, item.extras)} className="flex gap-3">
                  <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-md bg-paper">
                    {item.image && (
                      <Image src={item.image} alt={item.name} fill sizes="56px" className="object-cover" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{item.name}</p>
                    <p className="text-xs text-muted">
                      {customisationSummary(item)} · Qty {item.quantity}
                    </p>
                  </div>
                  <p className="text-sm font-medium">{formatPrice(item.price * item.quantity)}</p>
                </li>
              ))}
            </ul>

            <div className="mt-5 border-t border-line pt-4">
              <div className="flex gap-2">
                <Input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Coupon code"
                  aria-label="Coupon code"
                  disabled={couponLoading}
                />
                <Button type="button" variant="outline" onClick={applyCoupon} disabled={couponLoading || !couponInput.trim()}>
                  {couponLoading ? <Loader2 className="animate-spin" /> : <Tag />}
                  Apply
                </Button>
              </div>
              {couponError && <p className="mt-2 text-xs text-error">{couponError}</p>}
              {coupon && (
                <p className="mt-2 flex items-center justify-between text-xs text-success">
                  <span>
                    Coupon {coupon.code} applied — {formatPrice(coupon.discount)} off
                  </span>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 text-muted underline underline-offset-2"
                    onClick={() => {
                      setCoupon(null);
                      setCouponInput("");
                    }}
                  >
                    <Trash2 className="h-3 w-3" /> Remove
                  </button>
                </p>
              )}
            </div>

            <dl className="mt-5 space-y-2 border-t border-line pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd>{formatPrice(cartSubtotal)}</dd>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-success">
                  <dt>Discount{coupon ? ` (${coupon.code})` : ""}</dt>
                  <dd>−{formatPrice(discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-muted">Delivery</dt>
                <dd>{deliveryCharge === 0 ? "FREE" : formatPrice(deliveryCharge)}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-2 text-base font-semibold">
                <dt>Total</dt>
                <dd>
                  <RollingNumber value={formatPrice(total)} />
                </dd>
              </div>
            </dl>

            <Button type="submit" size="lg" className="mt-5 w-full" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="animate-spin" /> Placing order…
                </>
              ) : (
                <>
                  <Lock /> Place Order · <RollingNumber value={formatPrice(total)} />
                </>
              )}
            </Button>
            <p className="mt-3 text-center text-xs text-muted">
              Prices and stock are verified once more before your order is placed.
            </p>
          </motion.aside>
        </div>
      </form>
    </div>
  );
}

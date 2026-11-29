"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Image from "next/image";
import Link from "next/link";
import { Check, Package, PackageSearch, X } from "lucide-react";
import type { Order, OrderStatus } from "@/lib/types";
import { formatPrice } from "@/lib/format";
import { customisationSummary } from "@/lib/food-pricing";
import { ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS } from "@/lib/orders";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label-badge";
import { cn } from "@/lib/utils";

const schema = z.object({
  orderNumber: z.string().min(3, "Please enter your order number."),
  phone: z.string().min(10, "Please enter the phone number used at checkout."),
});

type FormValues = z.infer<typeof schema>;

const TIMELINE: OrderStatus[] = ["pending", "confirmed", "processing", "shipped", "delivered"];

interface TrackResponse {
  order?: Order;
  message?: string;
  error?: string;
}

function isOrder(value: unknown): value is Order {
  return (
    typeof value === "object" &&
    value !== null &&
    "orderNumber" in value &&
    "status" in value &&
    Array.isArray((value as Order).items)
  );
}

export default function TrackOrderPage() {
  const [order, setOrder] = useState<Order | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: FormValues) => {
    setLookupError(null);
    setOrder(null);
    setSearched(false);
    try {
      const qs = new URLSearchParams({
        orderNumber: values.orderNumber.trim(),
        phone: values.phone.trim(),
      });
      const res = await fetch(`/api/orders/track?${qs.toString()}`);
      const data = (await res.json().catch(() => ({}))) as TrackResponse & Record<string, unknown>;
      // Accept either a bare Order or a wrapped { order } response.
      const found = isOrder(data) ? data : isOrder(data.order) ? data.order : null;
      if (!res.ok || !found) {
        setLookupError(
          data.message ?? data.error ?? "No order found with that order number and phone number.",
        );
        setSearched(true);
        return;
      }
      setOrder(found);
      setSearched(true);
    } catch {
      setLookupError("Could not look up your order right now. Please try again.");
      setSearched(true);
    }
  };

  const currentIndex = order ? TIMELINE.indexOf(order.status) : -1;
  const cancelled = order?.status === "cancelled";

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">Track Your Order</h1>
      <p className="mt-2 text-sm text-muted sm:text-base">
        Enter your order number and the phone number you used at checkout.
      </p>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="mt-8 rounded-lg border border-line bg-card p-5 sm:p-6"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="track-order-number">Order number</Label>
            <Input
              id="track-order-number"
              placeholder="e.g. VL-20261121-0042"
              autoComplete="off"
              {...register("orderNumber")}
            />
            {errors.orderNumber && (
              <p role="alert" className="text-xs text-error">
                {errors.orderNumber.message}
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="track-phone">Phone number</Label>
            <Input
              id="track-phone"
              type="tel"
              placeholder="01XXXXXXXXX"
              autoComplete="tel"
              {...register("phone")}
            />
            {errors.phone && (
              <p role="alert" className="text-xs text-error">
                {errors.phone.message}
              </p>
            )}
          </div>
        </div>
        <Button type="submit" size="lg" disabled={isSubmitting} className="mt-5 w-full sm:w-auto">
          {isSubmitting ? "Looking up…" : "Track Order"}
        </Button>
      </form>

      {lookupError && (
        <div role="alert" className="mt-6 flex items-start gap-3 rounded-lg border border-line bg-card px-5 py-4">
          <PackageSearch className="mt-0.5 h-5 w-5 shrink-0 text-muted" aria-hidden />
          <div>
            <p className="text-sm font-semibold text-ink">Order not found</p>
            <p className="mt-1 text-sm text-muted">{lookupError}</p>
            <p className="mt-2 text-sm text-muted">
              Double-check the order number from your confirmation, or{" "}
              <Link href="/contact" className="font-medium text-ink underline">
                contact us
              </Link>
              .
            </p>
          </div>
        </div>
      )}

      {order && (
        <div className="mt-6 space-y-6">
          {/* Status timeline */}
          <div className="rounded-lg border border-line bg-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-ink">Order {order.orderNumber}</h2>
              <span
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-semibold",
                  cancelled ? "bg-error/10 text-error" : "bg-success/10 text-success",
                )}
              >
                {ORDER_STATUS_LABELS[order.status] ?? order.status}
              </span>
            </div>
            <p className="mt-1 text-sm text-muted">
              Placed {new Date(order.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })} ·{" "}
              {PAYMENT_METHOD_LABELS[order.paymentMethod] ?? order.paymentMethod} ·{" "}
              {order.paymentStatus === "paid" ? "Paid" : "Payment pending"}
            </p>

            {cancelled ? (
              <div className="mt-6 flex items-center gap-3 rounded-md bg-error/10 px-4 py-3 text-sm font-medium text-error">
                <X className="h-5 w-5 shrink-0" aria-hidden />
                This order was cancelled. If you paid in advance, your refund is on its way.
              </div>
            ) : (
              <ol className="mt-6 space-y-0" aria-label="Delivery progress">
                {TIMELINE.map((step, i) => {
                  const done = currentIndex >= 0 && i <= currentIndex;
                  const isCurrent = i === currentIndex;
                  const historyEntry = order.statusHistory?.find((h) => h.status === step);
                  return (
                    <li key={step} className="relative flex gap-3 pb-6 last:pb-0">
                      {i < TIMELINE.length - 1 && (
                        <span
                          aria-hidden
                          className={cn(
                            "absolute left-[15px] top-8 h-[calc(100%-2rem)] w-0.5",
                            done ? "bg-night" : "bg-line",
                          )}
                        />
                      )}
                      <span
                        className={cn(
                          "relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border",
                          done ? "border-accent bg-accent text-black" : "border-line bg-card text-muted",
                        )}
                      >
                        {done ? <Check className="h-4 w-4" /> : <Package className="h-4 w-4" />}
                      </span>
                      <div className="min-w-0 pt-1">
                        <p className={cn("text-sm font-semibold", done ? "text-ink" : "text-muted")}>
                          {ORDER_STATUS_LABELS[step] ?? step}
                          {isCurrent && <span className="ml-2 text-xs font-medium text-success">· Current status</span>}
                        </p>
                        {historyEntry && (
                          <p className="text-xs text-muted">
                            {new Date(historyEntry.at).toLocaleString("en-GB", {
                              day: "numeric",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                            {historyEntry.note ? ` — ${historyEntry.note}` : ""}
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>

          {/* Items + totals */}
          <div className="rounded-lg border border-line bg-card p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-ink">Items</h2>
            <ul className="mt-4 divide-y divide-line">
              {order.items.map((item, i) => (
                <li key={`${item.productId}-${i}`} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="relative h-14 w-12 shrink-0 overflow-hidden rounded-md bg-paper">
                    {item.image && (
                      <Image src={item.image} alt="" fill sizes="48px" className="object-cover" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink">{item.name}</span>
                    <span className="block text-xs text-muted">
                      {customisationSummary(item)} · Qty {item.quantity}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm font-semibold text-ink">
                    {formatPrice(item.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-1.5 border-t border-line pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd className="font-medium">{formatPrice(order.subtotal)}</dd>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-success">
                  <dt>Discount{order.couponCode ? ` (${order.couponCode})` : ""}</dt>
                  <dd className="font-medium">−{formatPrice(order.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-muted">Delivery</dt>
                <dd className="font-medium">{order.deliveryCharge === 0 ? "FREE" : formatPrice(order.deliveryCharge)}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-2.5 text-base font-bold">
                <dt>Total</dt>
                <dd>{formatPrice(order.total)}</dd>
              </div>
            </dl>
          </div>

          <p className="text-center text-sm text-muted">
            Need help with this order?{" "}
            <Link href="/contact" className="font-medium text-ink underline">
              Contact us
            </Link>
            .
          </p>
        </div>
      )}

      {searched && !order && !lookupError && (
        <p className="mt-6 text-center text-sm text-muted">No order to show.</p>
      )}
    </div>
  );
}

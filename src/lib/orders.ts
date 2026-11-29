/**
 * Order + checkout business rules — shared by the checkout page, the
 * orders API and the admin dashboard. The BACKEND is the source of
 * truth for prices, stock and delivery charges at checkout time.
 */
import { brand } from "@/config/brand";
import type { DeliveryZone, PaymentMethod } from "./types";

/** Delivery charge for a zone, applying the free-shipping threshold. */
export function deliveryChargeFor(zone: DeliveryZone, subtotal: number): number {
  if (subtotal >= brand.delivery.freeShippingThreshold) return 0;
  return zone === "inside-dhaka" ? brand.delivery.insideDhaka : brand.delivery.outsideDhaka;
}

/** Human-readable order number, e.g. "VL-20261121-0042". */
export function generateOrderNumber(seq: number): string {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  return `VL-${date}-${String(seq).padStart(4, "0")}`;
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cod: "Cash on Delivery",
  bkash: "bKash",
  nagad: "Nagad",
  card: "Card Payment (SSLCommerz)",
};

export const ORDER_STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

/** Statuses a customer may cancel from (before shipping). */
export const CANCELLABLE_STATUSES = ["pending", "confirmed"] as const;

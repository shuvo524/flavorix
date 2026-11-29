/**
 * Shared server-side helpers for the admin area (pages + API routes).
 * Mongo documents may store dates as ISO strings or Date objects and
 * ids as ObjectId or string (Better Auth users use string ids), so
 * everything is normalized here before it reaches the UI or JSON.
 */
import type { Category, Coupon, Banner, Order, OrderStatus, Product } from "@/lib/types";

/** Normalize a stored date (string | Date | unknown) to an ISO string. */
export function toISO(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string" && value) return value;
  if (typeof value === "number") return new Date(value).toISOString();
  return new Date(0).toISOString();
}

/** Normalize a stored id (ObjectId | string) to a plain string. */
export function docId(doc: { _id?: unknown; id?: unknown }): string {
  if (doc._id !== undefined && doc._id !== null) return String(doc._id);
  if (typeof doc.id === "string") return doc.id;
  return "";
}

type RawDoc = Record<string, unknown>;

function base(doc: RawDoc): { id: string } {
  return { id: docId(doc as { _id?: unknown; id?: unknown }) };
}

export function serializeProduct(doc: RawDoc): Product {
  const { _id: _ignored, ...rest } = doc;
  void _ignored;
  return {
    ...(rest as unknown as Product),
    ...base(doc),
    createdAt: toISO(doc.createdAt),
    updatedAt: toISO(doc.updatedAt),
  };
}

export function serializeCategory(doc: RawDoc): Category {
  const { _id: _ignored, ...rest } = doc;
  void _ignored;
  return { ...(rest as unknown as Category), ...base(doc) };
}

export function serializeCoupon(doc: RawDoc): Coupon {
  const { _id: _ignored, ...rest } = doc;
  void _ignored;
  const coupon = { ...(rest as unknown as Coupon), ...base(doc) };
  if (doc.expiresAt) coupon.expiresAt = toISO(doc.expiresAt);
  return coupon;
}

export function serializeBanner(doc: RawDoc): Banner {
  const { _id: _ignored, ...rest } = doc;
  void _ignored;
  return { ...(rest as unknown as Banner), ...base(doc) };
}

export function serializeOrder(doc: RawDoc): Order {
  const { _id: _ignored, ...rest } = doc;
  void _ignored;
  const history = Array.isArray(doc.statusHistory)
    ? (doc.statusHistory as Array<Record<string, unknown>>).map((h) => ({
        status: h.status as OrderStatus,
        at: toISO(h.at),
        note: typeof h.note === "string" ? h.note : undefined,
      }))
    : [];
  return {
    ...(rest as unknown as Order),
    ...base(doc),
    statusHistory: history,
    createdAt: toISO(doc.createdAt),
    updatedAt: toISO(doc.updatedAt),
  };
}

export interface AdminCustomer {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  createdAt: string;
  orderCount: number;
  totalSpent: number;
}

export function serializeCustomer(
  doc: RawDoc,
  orderCount: number,
  totalSpent: number,
): AdminCustomer {
  return {
    id: docId(doc as { _id?: unknown; id?: unknown }),
    name: typeof doc.name === "string" ? doc.name : "",
    email: typeof doc.email === "string" ? doc.email : "",
    phone: typeof doc.phone === "string" ? doc.phone : "",
    role: typeof doc.role === "string" ? doc.role : "customer",
    createdAt: toISO(doc.createdAt),
    orderCount,
    totalSpent,
  };
}

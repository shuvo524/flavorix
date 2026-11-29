/**
 * Shared logic for the SSLCommerz success / fail / cancel / IPN
 * callbacks. SSLCommerz POSTs form-encoded data to these URLs.
 *
 * Security rule: a callback is only trusted after the val_id is
 * validated against SSLCommerz's validation server (see
 * validateTransaction). The callback's own status/amount fields are
 * never trusted on their own.
 */
import { getCollection, COLLECTIONS } from "@/lib/db";
import { validateTransaction } from "@/lib/sslcommerz";
import type { OrderStatus } from "@/lib/types";

type RawDoc = Record<string, unknown>;

/** Mark an order paid after a validated callback. Idempotent: a second
 *  validation for the same val_id is a no-op (IPN + success both fire). */
export async function markOrderPaid(
  orderNumber: string,
  valId: string,
  amount: number,
): Promise<{ ok: boolean; orderNumber: string; error?: string }> {
  const col = await getCollection(COLLECTIONS.orders);
  const doc = (await col.findOne({ orderNumber })) as unknown as RawDoc | null;
  if (!doc) return { ok: false, orderNumber, error: "Order not found." };

  if (doc.paymentStatus === "paid" && doc.transactionId === valId) {
    return { ok: true, orderNumber }; // duplicate callback (IPN + success)
  }
  if (doc.paymentStatus === "paid") {
    return { ok: true, orderNumber }; // already paid via another attempt
  }
  const total = typeof doc.total === "number" ? doc.total : 0;
  if (Math.abs(total - amount) > 0.01) {
    return { ok: false, orderNumber, error: `Paid amount ৳${amount} does not match order total ৳${total}.` };
  }

  const now = new Date().toISOString();
  const prevStatus = doc.status as OrderStatus;
  const nextStatus: OrderStatus = prevStatus === "pending" ? "confirmed" : prevStatus;
  await col.updateOne(
    { orderNumber },
    {
      $set: { paymentStatus: "paid", status: nextStatus, transactionId: valId, updatedAt: now },
      $push: {
        statusHistory: {
          status: nextStatus,
          at: now,
          note: "Online payment verified (SSLCommerz).",
        },
      },
    },
  );
  return { ok: true, orderNumber };
}

/** Mark an order's payment as failed (fail/cancel callbacks). */
export async function markOrderPaymentFailed(
  orderNumber: string,
  reason: string,
): Promise<void> {
  const col = await getCollection(COLLECTIONS.orders);
  const doc = (await col.findOne({ orderNumber })) as unknown as RawDoc | null;
  if (!doc || doc.paymentStatus === "paid") return; // never downgrade a paid order
  const now = new Date().toISOString();
  await col.updateOne(
    { orderNumber },
    {
      $set: { paymentStatus: "failed", updatedAt: now },
      $push: {
        statusHistory: {
          status: doc.status as OrderStatus,
          at: now,
          note: reason,
        },
      },
    },
  );
}

/**
 * Handle a success/IPN callback: validate the val_id, then mark the
 * order paid. Returns the order number to redirect to (or null).
 */
export async function handleValidatedCallback(
  form: FormData,
): Promise<{ ok: boolean; orderNumber: string | null; error?: string }> {
  const tranId = String(form.get("tran_id") ?? "");
  const valId = String(form.get("val_id") ?? "");
  if (!tranId || !valId) {
    return { ok: false, orderNumber: tranId || null, error: "Missing tran_id or val_id." };
  }
  const validation = await validateTransaction(valId);
  if (!validation.ok) {
    return { ok: false, orderNumber: tranId, error: validation.error };
  }
  if (validation.tranId !== tranId) {
    return { ok: false, orderNumber: tranId, error: "Transaction id mismatch." };
  }
  const marked = await markOrderPaid(tranId, valId, validation.amount);
  return { ok: marked.ok, orderNumber: tranId, error: marked.error };
}

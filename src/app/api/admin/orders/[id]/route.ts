import { NextResponse } from "next/server";
import { getCollection, COLLECTIONS, toObjectId } from "@/lib/db";
import { orderStatusUpdateSchema } from "@/lib/admin-validations";
import { serializeOrder } from "@/app/admin/_lib/serialize";
import type { OrderStatus } from "@/lib/types";
import { jsonError, readJsonBody, requireAdminApi } from "../../_helpers";

type RawDoc = Record<string, unknown>;
type Ctx = { params: Promise<{ id: string }> };

/** Statuses a cancelled order restores stock from (not shipped/delivered). */
const STOCK_RESTORE_FROM: OrderStatus[] = ["pending", "confirmed", "processing"];

async function restoreStock(order: RawDoc): Promise<void> {
  const items = Array.isArray(order.items) ? order.items : [];
  if (items.length === 0) return;
  const prodCol = await getCollection(COLLECTIONS.products);
  for (const item of items as Array<Record<string, unknown>>) {
    const productId = typeof item.productId === "string" ? item.productId : "";
    const qty = typeof item.quantity === "number" ? item.quantity : 0;
    const oid = productId ? toObjectId(productId) : null;
    if (!oid || qty <= 0) continue;
    const size = typeof item.size === "string" ? item.size : "";
    const color = typeof item.color === "string" ? item.color : "";
    // Restore total stock, and the matching variant stock when the
    // product tracks variants (size×color).
    await prodCol.updateOne(
      { _id: oid, "variants.size": size, "variants.color": color },
      { $inc: { stock: qty, "variants.$.stock": qty } },
    ).then(async (res) => {
      if (res.matchedCount === 0) {
        await prodCol.updateOne({ _id: oid }, { $inc: { stock: qty } });
      }
    });
  }
}

export async function GET(_req: Request, { params }: Ctx) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const oid = toObjectId((await params).id);
  if (!oid) return jsonError("Invalid order id.", 400);
  const col = await getCollection(COLLECTIONS.orders);
  const doc = await col.findOne({ _id: oid });
  if (!doc) return jsonError("Order not found.", 404);
  return NextResponse.json({ order: serializeOrder(doc as unknown as RawDoc) });
}

export async function PUT(req: Request, { params }: Ctx) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const oid = toObjectId((await params).id);
  if (!oid) return jsonError("Invalid order id.", 400);
  const body = await readJsonBody(req);
  if (!body) return jsonError("Invalid JSON body.", 400);

  const parsed = orderStatusUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed.", issues: parsed.error.issues }, { status: 400 });
  }

  try {
    const col = await getCollection(COLLECTIONS.orders);
    const doc = (await col.findOne({ _id: oid })) as unknown as RawDoc | null;
    if (!doc) return jsonError("Order not found.", 404);

    const prevStatus = doc.status as OrderStatus;
    const nextStatus = parsed.data.status;
    if (prevStatus === "cancelled" && nextStatus !== "cancelled") {
      return jsonError("A cancelled order cannot be moved back to another status.", 400);
    }
    if (prevStatus === "delivered" && nextStatus === "cancelled") {
      return jsonError("A delivered order cannot be cancelled — process a return instead.", 400);
    }

    const now = new Date().toISOString();
    const historyEntry = {
      status: nextStatus,
      at: now,
      ...(parsed.data.note ? { note: parsed.data.note } : {}),
    };

    const updated = await col.findOneAndUpdate(
      { _id: oid },
      {
        $set: { status: nextStatus, updatedAt: now },
        $push: { statusHistory: historyEntry },
      },
      { returnDocument: "after" },
    );
    if (!updated) return jsonError("Order not found.", 404);

    // Cancelling releases the reserved stock back to the catalogue.
    if (nextStatus === "cancelled" && STOCK_RESTORE_FROM.includes(prevStatus)) {
      await restoreStock(doc);
    }

    return NextResponse.json({ order: serializeOrder(updated as unknown as RawDoc) });
  } catch {
    return jsonError("Could not update the order.", 500);
  }
}

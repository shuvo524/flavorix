import type { Metadata } from "next";
import Link from "next/link";
import { Package } from "lucide-react";
import { requireUser } from "@/lib/require-admin";
import { getCollection, COLLECTIONS, toClient } from "@/lib/db";
import { formatPrice } from "@/lib/format";
import type { Order } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { OrderStatusBadge } from "./order-status-badge";

export const metadata: Metadata = {
  title: "My Orders",
  description: "View your order history.",
};

export default async function AccountOrdersPage() {
  const user = await requireUser();
  const col = await getCollection(COLLECTIONS.orders);
  const docs = await col.find({ userId: user.id }).sort({ createdAt: -1 }).toArray();
  const orders = docs.map((d) => toClient(d) as unknown as Order);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:py-10">
      <h1 className="font-display text-2xl font-semibold sm:text-3xl">My Orders</h1>
      <p className="mt-1 text-sm text-muted">
        {orders.length === 0
          ? "You have not placed any orders yet."
          : `${orders.length} order${orders.length === 1 ? "" : "s"} — newest first.`}
      </p>

      {orders.length === 0 ? (
        <div className="mt-8 rounded-lg border border-line bg-card p-10 text-center">
          <Package className="mx-auto h-10 w-10 text-muted" aria-hidden />
          <p className="mt-3 text-sm text-muted">No orders yet. When you place an order, it will show up here.</p>
          <Button asChild className="mt-5">
            <Link href="/products">Start Shopping</Link>
          </Button>
        </div>
      ) : (
        <ul className="mt-6 space-y-4">
          {orders.map((order) => (
            <li key={order.id}>
              <Link
                href={`/account/orders/${order.id}`}
                className="block rounded-lg border border-line bg-card p-5 transition-colors hover:bg-paper"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-sm font-semibold">{order.orderNumber}</p>
                    <p className="text-xs text-muted">
                      {new Date(order.createdAt).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}{" "}
                      · {order.items.reduce((n, i) => n + i.quantity, 0)} item
                      {order.items.reduce((n, i) => n + i.quantity, 0) === 1 ? "" : "s"}
                    </p>
                  </div>
                  <OrderStatusBadge status={order.status} />
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
                  <p className="truncate text-sm text-muted">
                    {order.items.map((i) => i.name).join(", ")}
                  </p>
                  <p className="ml-4 shrink-0 text-sm font-semibold">{formatPrice(order.total)}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

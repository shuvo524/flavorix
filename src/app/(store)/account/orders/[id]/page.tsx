import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/require-admin";
import { getCollection, COLLECTIONS, toClient, toObjectId } from "@/lib/db";
import { formatPrice } from "@/lib/format";
import { CANCELLABLE_STATUSES, ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS } from "@/lib/orders";
import type { Order } from "@/lib/types";
import { customisationSummary } from "@/lib/food-pricing";
import { OrderStatusBadge } from "../order-status-badge";
import { CancelOrderButton } from "./cancel-order-button";

export const metadata: Metadata = {
  title: "Order Details",
  description: "View the details of one of your orders.",
};

/** Order details — owner only. Anyone else (or a bad id) is sent back
 *  to the order list. Admins use /admin/orders/[id] instead. */
export default async function AccountOrderDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();

  const oid = toObjectId(id);
  if (!oid) redirect("/account/orders");
  const col = await getCollection(COLLECTIONS.orders);
  const doc = await col.findOne({ _id: oid });
  if (!doc) redirect("/account/orders");
  const order = toClient(doc) as unknown as Order;
  if (order.userId !== user.id) redirect("/account/orders");

  const cancellable = (CANCELLABLE_STATUSES as readonly string[]).includes(order.status);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:py-10">
      <Link
        href="/account/orders"
        className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" /> Back to orders
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-mono text-xl font-semibold sm:text-2xl">{order.orderNumber}</h1>
          <p className="mt-1 text-sm text-muted">
            Placed{" "}
            {new Date(order.createdAt).toLocaleDateString("en-GB", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </p>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          {/* Items */}
          <section className="rounded-lg border border-line bg-card p-5 sm:p-6">
            <h2 className="text-base font-semibold">Items</h2>
            <ul className="mt-4 space-y-4">
              {order.items.map((item, i) => (
                <li key={`${item.productId}-${item.size}-${i}`} className="flex gap-3">
                  <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-md bg-paper">
                    {item.image && (
                      <Image src={item.image} alt={item.name} fill sizes="64px" className="object-cover" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">
                      <Link href={`/products/${item.slug}`} className="hover:underline">
                        {item.name}
                      </Link>
                    </p>
                    <p className="text-xs text-muted">
                      {customisationSummary(item)} · Qty {item.quantity}
                    </p>
                    <p className="mt-1 text-sm">{formatPrice(item.price)} each</p>
                  </div>
                  <p className="text-sm font-medium">{formatPrice(item.price * item.quantity)}</p>
                </li>
              ))}
            </ul>
            <dl className="mt-5 space-y-2 border-t border-line pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd>{formatPrice(order.subtotal)}</dd>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-success">
                  <dt>Discount{order.couponCode ? ` (${order.couponCode})` : ""}</dt>
                  <dd>−{formatPrice(order.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-muted">Delivery</dt>
                <dd>{order.deliveryCharge === 0 ? "FREE" : formatPrice(order.deliveryCharge)}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-2 text-base font-semibold">
                <dt>Total</dt>
                <dd>{formatPrice(order.total)}</dd>
              </div>
            </dl>
          </section>

          {/* Status timeline */}
          <section className="rounded-lg border border-line bg-card p-5 sm:p-6">
            <h2 className="text-base font-semibold">Status history</h2>
            <ol className="mt-4 space-y-3">
              {order.statusHistory.map((entry, i) => (
                <li key={`${entry.status}-${entry.at}-${i}`} className="flex items-baseline gap-3 text-sm">
                  <span className="font-medium">{ORDER_STATUS_LABELS[entry.status] ?? entry.status}</span>
                  <span className="text-xs text-muted">
                    {new Date(entry.at).toLocaleString("en-GB", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                  {entry.note && <span className="text-xs text-muted">— {entry.note}</span>}
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className="space-y-6">
          {/* Shipping + payment */}
          <section className="rounded-lg border border-line bg-card p-5 sm:p-6">
            <h2 className="text-base font-semibold">Shipping address</h2>
            <address className="mt-3 text-sm not-italic leading-relaxed text-muted">
              {order.shipping.fullName}
              <br />
              {order.shipping.address}
              <br />
              {order.shipping.area}, {order.shipping.district}
              {order.shipping.postalCode ? ` ${order.shipping.postalCode}` : ""}
              <br />
              {order.shipping.phone}
              <br />
              {order.shipping.email}
            </address>
          </section>

          <section className="rounded-lg border border-line bg-card p-5 sm:p-6">
            <h2 className="text-base font-semibold">Payment</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Method</dt>
                <dd className="font-medium">{PAYMENT_METHOD_LABELS[order.paymentMethod]}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Status</dt>
                <dd className="font-medium capitalize">{order.paymentStatus}</dd>
              </div>
              {order.transactionId && (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Transaction ID</dt>
                  <dd className="break-all font-mono text-xs">{order.transactionId}</dd>
                </div>
              )}
            </dl>
          </section>

          {cancellable && (
            <section className="rounded-lg border border-line bg-card p-5 sm:p-6">
              <h2 className="text-base font-semibold">Need to cancel?</h2>
              <p className="mt-2 text-sm text-muted">
                You can cancel this order while it is still pending or confirmed.
              </p>
              <CancelOrderButton orderId={order.id} />
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

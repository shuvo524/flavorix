import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCollection, COLLECTIONS, toObjectId } from "@/lib/db";
import { formatPrice } from "@/lib/format";
import { customisationSummary } from "@/lib/food-pricing";
import { ORDER_STATUS_LABELS } from "@/lib/orders";
import { serializeOrder } from "../../_lib/serialize";
import { Button } from "@/components/ui/button";
import { OrderStatusForm } from "../../_components/order-status-form";
import { OrderStatusBadge, PaymentMethodLabel, PaymentStatusBadge } from "../../_components/status-badge";

export const metadata: Metadata = { title: "Order details" };

type RawDoc = Record<string, unknown>;

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const oid = toObjectId(id);
  if (!oid) notFound();
  const col = await getCollection(COLLECTIONS.orders);
  const doc = (await col.findOne({ _id: oid })) as unknown as RawDoc | null;
  if (!doc) notFound();
  const order = serializeOrder(doc);

  const placedAt = new Date(order.createdAt).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" size="sm" asChild>
          <Link href="/admin/orders">
            <ArrowLeft className="h-4 w-4" aria-hidden /> Orders
          </Link>
        </Button>
        <h1 className="text-2xl font-semibold tracking-tight">{order.orderNumber}</h1>
        <OrderStatusBadge status={order.status} />
        <PaymentStatusBadge status={order.paymentStatus} />
      </div>
      <p className="-mt-3 text-sm text-muted">Placed {placedAt}</p>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {/* Items */}
          <section className="rounded-lg border border-line bg-card p-4 sm:p-6">
            <h2 className="mb-4 text-base font-semibold">Items</h2>
            <ul className="divide-y divide-line">
              {order.items.map((item, i) => (
                <li key={`${item.productId}-${i}`} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-md bg-paper">
                    {item.image && (
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        sizes="56px"
                        className="object-cover"
                        unoptimized={item.image.startsWith("/uploads/")}
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{item.name}</p>
                    <p className="text-xs text-muted">
                      {customisationSummary(item)} · Qty {item.quantity}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-medium">
                    {formatPrice(item.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd>{formatPrice(order.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Delivery</dt>
                <dd>{order.deliveryCharge === 0 ? "Free" : formatPrice(order.deliveryCharge)}</dd>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between">
                  <dt className="text-muted">
                    Discount{order.couponCode ? ` (${order.couponCode})` : ""}
                  </dt>
                  <dd>−{formatPrice(order.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between border-t border-line pt-2 text-base font-semibold">
                <dt>Total</dt>
                <dd>{formatPrice(order.total)}</dd>
              </div>
            </dl>
          </section>

          {/* Timeline */}
          <section className="rounded-lg border border-line bg-card p-4 sm:p-6">
            <h2 className="mb-4 text-base font-semibold">Status timeline</h2>
            {order.statusHistory.length === 0 ? (
              <p className="text-sm text-muted">No status updates recorded yet.</p>
            ) : (
              <ol className="space-y-4">
                {[...order.statusHistory].reverse().map((entry, i) => (
                  <li key={`${entry.at}-${i}`} className="flex gap-3">
                    <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-night" aria-hidden />
                    <div>
                      <p className="text-sm font-medium">
                        {ORDER_STATUS_LABELS[entry.status] ?? entry.status}
                      </p>
                      <p className="text-xs text-muted">
                        {new Date(entry.at).toLocaleString("en-GB", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                      {entry.note && <p className="mt-1 text-sm text-muted">{entry.note}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <div className="space-y-4">
          {/* Customer */}
          <section className="rounded-lg border border-line bg-card p-4 sm:p-6">
            <h2 className="mb-3 text-base font-semibold">Customer</h2>
            <dl className="space-y-2 text-sm">
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted">Name</dt>
                <dd className="font-medium">{order.shipping.fullName}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted">Phone</dt>
                <dd>
                  <a href={`tel:${order.shipping.phone}`} className="hover:underline">
                    {order.shipping.phone}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted">Email</dt>
                <dd className="break-all">
                  <a href={`mailto:${order.shipping.email}`} className="hover:underline">
                    {order.shipping.email}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted">Delivery address</dt>
                <dd>
                  {order.shipping.address}, {order.shipping.area}, {order.shipping.district}
                  {order.shipping.postalCode ? ` ${order.shipping.postalCode}` : ""}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted">Zone</dt>
                <dd>
                  {order.deliveryZone === "inside-dhaka" ? "Inside Dhaka" : "Outside Dhaka"}
                </dd>
              </div>
            </dl>
            <Button variant="outline" size="sm" className="mt-4" asChild>
              <Link href={`/admin/orders?email=${encodeURIComponent(order.shipping.email)}`}>
                All orders from this customer
              </Link>
            </Button>
          </section>

          {/* Payment */}
          <section className="rounded-lg border border-line bg-card p-4 sm:p-6">
            <h2 className="mb-3 text-base font-semibold">Payment</h2>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Method</dt>
                <dd>
                  <PaymentMethodLabel method={order.paymentMethod} />
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Status</dt>
                <dd>
                  <PaymentStatusBadge status={order.paymentStatus} />
                </dd>
              </div>
              {order.transactionId && (
                <div className="flex justify-between gap-3">
                  <dt className="shrink-0 text-muted">Transaction</dt>
                  <dd className="break-all text-right font-mono text-xs">{order.transactionId}</dd>
                </div>
              )}
            </dl>
          </section>

          <OrderStatusForm order={order} />
        </div>
      </div>
    </div>
  );
}

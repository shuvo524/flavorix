import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getAnalytics } from "../_lib/stats";
import { formatPrice } from "@/lib/format";
import { ORDER_STATUS_LABELS } from "@/lib/orders";
import { OrderStatusBadge } from "../_components/status-badge";

export const metadata: Metadata = { title: "Analytics" };

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-lg border border-line bg-card p-4 sm:p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{value}</p>
      {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
    </div>
  );
}

export default async function AdminAnalyticsPage() {
  const a = await getAnalytics();
  const maxStatus = Math.max(1, ...a.ordersByStatus.map((s) => s.count));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Analytics</h1>
        <p className="mt-1 text-sm text-muted">
          Revenue and product performance. Cancelled orders are excluded from revenue.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Total revenue" value={formatPrice(a.totalRevenue)} sub={`${a.totalOrders} orders all time`} />
        <StatCard label="Revenue — 7 days" value={formatPrice(a.revenueLast7Days)} sub={`${a.ordersLast7Days} orders`} />
        <StatCard label="Revenue — 30 days" value={formatPrice(a.revenueLast30Days)} sub={`${a.ordersLast30Days} orders`} />
        <StatCard label="Avg. order value" value={formatPrice(a.averageOrderValue)} sub={`${a.customers} customers`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Orders by status */}
        <section className="rounded-lg border border-line bg-card p-4 sm:p-5">
          <h2 className="mb-4 text-base font-semibold">Orders by status</h2>
          <ul className="space-y-3">
            {a.ordersByStatus.map(({ status, count }) => (
              <li key={status} className="flex items-center gap-3 text-sm">
                <span className="w-28 shrink-0">
                  <OrderStatusBadge status={status} />
                </span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-paper">
                  <div
                    className="h-full rounded-full bg-night"
                    style={{ width: `${count === 0 ? 0 : Math.max(4, (count / maxStatus) * 100)}%` }}
                  />
                </div>
                <span className="w-10 shrink-0 text-right font-medium">{count}</span>
                <span className="hidden w-24 shrink-0 text-right text-xs text-muted sm:block">
                  {ORDER_STATUS_LABELS[status]}
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* Top products by revenue */}
        <section className="rounded-lg border border-line bg-card p-4 sm:p-5">
          <h2 className="mb-4 text-base font-semibold">Top products by revenue</h2>
          {a.topProducts.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">
              No sales yet — top products appear here once orders come in.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {a.topProducts.map((p, i) => (
                <li key={p.productId} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="w-5 shrink-0 text-sm font-semibold text-muted">{i + 1}.</span>
                  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-md bg-paper">
                    {p.image && (
                      <Image
                        src={p.image}
                        alt={p.name}
                        fill
                        sizes="48px"
                        className="object-cover"
                        unoptimized={p.image.startsWith("/uploads/")}
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/admin/products/${p.productId}`}
                      className="block truncate text-sm font-medium hover:underline"
                    >
                      {p.name}
                    </Link>
                    <p className="text-xs text-muted">
                      {p.units} sold
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-medium">{formatPrice(p.revenue)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

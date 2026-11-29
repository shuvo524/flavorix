import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Package, ShoppingBag, TrendingUp, Users } from "lucide-react";
import { getDashboardStats } from "./_lib/stats";
import { formatPrice } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { OrderStatusBadge } from "./_components/status-badge";

export const metadata: Metadata = { title: "Dashboard" };

function StatCard({
  label,
  value,
  icon: Icon,
  href,
}: {
  label: string;
  value: string;
  icon: typeof Package;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="rounded-lg border border-line bg-card p-4 transition-shadow hover:shadow-lift sm:p-5"
    >
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted">{label}</p>
        <Icon className="h-5 w-5 text-muted" aria-hidden />
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{value}</p>
    </Link>
  );
}

export default async function AdminOverviewPage() {
  const stats = await getDashboardStats();
  const maxDayRevenue = Math.max(1, ...stats.salesByDay.map((d) => d.revenue));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>
        <p className="mt-1 text-sm text-muted">What happened in your store, at a glance.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Total revenue" value={formatPrice(stats.revenue)} icon={TrendingUp} href="/admin/analytics" />
        <StatCard label="Total orders" value={String(stats.orders)} icon={ShoppingBag} href="/admin/orders" />
        <StatCard label="Customers" value={String(stats.customers)} icon={Users} href="/admin/customers" />
        <StatCard label="Products" value={String(stats.products)} icon={Package} href="/admin/products" />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        {/* Recent orders */}
        <section className="rounded-lg border border-line bg-card p-4 sm:p-5 lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold">Recent orders</h2>
            <Button variant="outline" size="sm" asChild>
              <Link href="/admin/orders">View all</Link>
            </Button>
          </div>
          {stats.recentOrders.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">No orders yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                    <th className="py-2 pr-3 font-medium">Order</th>
                    <th className="py-2 pr-3 font-medium">Customer</th>
                    <th className="py-2 pr-3 font-medium">Total</th>
                    <th className="py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recentOrders.map((order) => (
                    <tr key={order.id} className="border-b border-line last:border-0">
                      <td className="py-3 pr-3 font-medium">
                        <Link href={`/admin/orders/${order.id}`} className="hover:underline">
                          {order.orderNumber}
                        </Link>
                      </td>
                      <td className="py-3 pr-3">{order.shipping.fullName}</td>
                      <td className="py-3 pr-3">{formatPrice(order.total)}</td>
                      <td className="py-3">
                        <OrderStatusBadge status={order.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Best sellers */}
        <section className="rounded-lg border border-line bg-card p-4 sm:p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold">Best sellers</h2>
            <Button variant="outline" size="sm" asChild>
              <Link href="/admin/products">Products</Link>
            </Button>
          </div>
          {stats.bestSellers.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">No products yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {stats.bestSellers.map((product) => (
                <li key={product.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-md bg-paper">
                    {product.images[0] && (
                      <Image
                        src={product.images[0]}
                        alt={product.name}
                        fill
                        sizes="48px"
                        className="object-cover"
                        unoptimized={product.images[0].startsWith("/uploads/")}
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/admin/products/${product.id}`}
                      className="block truncate text-sm font-medium hover:underline"
                    >
                      {product.name}
                    </Link>
                    <p className="text-xs text-muted">
                      {product.reviewCount} review{product.reviewCount === 1 ? "" : "s"} · ★ {product.rating.toFixed(1)}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-medium">{formatPrice(product.price)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Sales by day */}
      <section className="rounded-lg border border-line bg-card p-4 sm:p-5">
        <h2 className="mb-4 text-base font-semibold">Sales — last 7 days</h2>
        {stats.salesByDay.every((d) => d.revenue === 0) ? (
          <p className="py-4 text-center text-sm text-muted">No sales in the last 7 days.</p>
        ) : (
          <ul className="space-y-3">
            {stats.salesByDay.map((day) => (
              <li key={day.date} className="flex items-center gap-3 text-sm">
                <span className="w-24 shrink-0 text-muted">
                  {new Date(`${day.date}T00:00:00`).toLocaleDateString("en-GB", {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                  })}
                </span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-paper">
                  <div
                    className="h-full rounded-full bg-night"
                    style={{ width: `${Math.max(day.revenue > 0 ? 4 : 0, (day.revenue / maxDayRevenue) * 100)}%` }}
                  />
                </div>
                <span className="w-28 shrink-0 text-right font-medium">{formatPrice(day.revenue)}</span>
                <span className="w-16 shrink-0 text-right text-xs text-muted">
                  {day.orders} order{day.orders === 1 ? "" : "s"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/**
 * Admin dashboard aggregations — shared by the overview/analytics pages
 * and the /api/admin/stats route so all three always agree.
 *
 * Revenue counts every non-cancelled order (COD orders are counted at
 * placement time, matching how the store reports sales; refunds are not
 * modelled yet — see README).
 */
import { getCollection, COLLECTIONS } from "@/lib/db";
import type { Order, OrderStatus, Product } from "@/lib/types";
import { serializeCustomer, serializeOrder, serializeProduct, toISO, type AdminCustomer } from "./serialize";

export interface SalesByDay {
  date: string;
  revenue: number;
  orders: number;
}

export interface DashboardStats {
  revenue: number;
  orders: number;
  customers: number;
  products: number;
  recentOrders: Order[];
  bestSellers: Product[];
  salesByDay: SalesByDay[];
}

export interface TopProductByRevenue {
  productId: string;
  name: string;
  image: string;
  units: number;
  revenue: number;
}

export interface AnalyticsData {
  totalRevenue: number;
  revenueLast7Days: number;
  revenueLast30Days: number;
  totalOrders: number;
  ordersLast7Days: number;
  ordersLast30Days: number;
  ordersByStatus: { status: OrderStatus; count: number }[];
  topProducts: TopProductByRevenue[];
  customers: number;
  averageOrderValue: number;
}

type RawDoc = Record<string, unknown>;

function isCounted(order: RawDoc): boolean {
  return order.status !== "cancelled";
}

function dayKey(iso: string): string {
  return iso.slice(0, 10);
}

function daysAgo(n: number): string {
  return new Date(Date.now() - n * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

async function getAllOrders(): Promise<RawDoc[]> {
  const col = await getCollection(COLLECTIONS.orders);
  return (await col.find({}).toArray()) as unknown as RawDoc[];
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const [ordersCol, productsCol, usersCol] = await Promise.all([
    getCollection(COLLECTIONS.orders),
    getCollection(COLLECTIONS.products),
    getCollection(COLLECTIONS.users),
  ]);

  const [orderDocs, productCount, customerCount, recentDocs, bestDocs] = await Promise.all([
    ordersCol.find({}).toArray(),
    productsCol.countDocuments({}),
    usersCol.countDocuments({ role: { $ne: "admin" } }),
    ordersCol.find({}).sort({ createdAt: -1 }).limit(8).toArray(),
    productsCol.find({}).sort({ reviewCount: -1 }).limit(5).toArray(),
  ]);

  const orders = orderDocs as unknown as RawDoc[];
  const counted = orders.filter(isCounted);
  const revenue = counted.reduce((sum, o) => sum + (typeof o.total === "number" ? o.total : 0), 0);

  // Sales by day for the last 7 days (oldest first, zero-filled).
  const byDay = new Map<string, { revenue: number; orders: number }>();
  for (let i = 6; i >= 0; i--) byDay.set(daysAgo(i), { revenue: 0, orders: 0 });
  for (const o of counted) {
    const key = dayKey(toISO(o.createdAt));
    const entry = byDay.get(key);
    if (entry) {
      entry.revenue += typeof o.total === "number" ? o.total : 0;
      entry.orders += 1;
    }
  }
  const salesByDay: SalesByDay[] = [...byDay.entries()].map(([date, v]) => ({
    date,
    revenue: v.revenue,
    orders: v.orders,
  }));

  return {
    revenue,
    orders: orders.length,
    customers: customerCount,
    products: productCount,
    recentOrders: (recentDocs as unknown as RawDoc[]).map(serializeOrder),
    bestSellers: (bestDocs as unknown as RawDoc[]).map(serializeProduct),
    salesByDay,
  };
}

export async function getAnalytics(): Promise<AnalyticsData> {
  const [orders, usersCol] = await Promise.all([
    getAllOrders(),
    getCollection(COLLECTIONS.users),
  ]);
  const customerCount = await usersCol.countDocuments({ role: { $ne: "admin" } });

  const counted = orders.filter(isCounted);
  const totalRevenue = counted.reduce((s, o) => s + (typeof o.total === "number" ? o.total : 0), 0);
  const since7 = daysAgo(7);
  const since30 = daysAgo(30);

  const inWindow = (o: RawDoc, since: string) => dayKey(toISO(o.createdAt)) >= since;
  const last7 = counted.filter((o) => inWindow(o, since7));
  const last30 = counted.filter((o) => inWindow(o, since30));
  const revenueLast7Days = last7.reduce((s, o) => s + (typeof o.total === "number" ? o.total : 0), 0);
  const revenueLast30Days = last30.reduce((s, o) => s + (typeof o.total === "number" ? o.total : 0), 0);

  const statusCounts = new Map<OrderStatus, number>();
  for (const o of orders) {
    const status = o.status as OrderStatus;
    statusCounts.set(status, (statusCounts.get(status) ?? 0) + 1);
  }
  const ordersByStatus = (
    ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"] as OrderStatus[]
  ).map((status) => ({ status, count: statusCounts.get(status) ?? 0 }));

  // Top products by revenue, computed from order line items.
  const byProduct = new Map<string, TopProductByRevenue>();
  for (const o of counted) {
    if (!Array.isArray(o.items)) continue;
    for (const item of o.items as Array<Record<string, unknown>>) {
      const productId = String(item.productId ?? "");
      const price = typeof item.price === "number" ? item.price : 0;
      const qty = typeof item.quantity === "number" ? item.quantity : 0;
      const existing = byProduct.get(productId);
      if (existing) {
        existing.units += qty;
        existing.revenue += price * qty;
      } else {
        byProduct.set(productId, {
          productId,
          name: typeof item.name === "string" ? item.name : "Unknown product",
          image: typeof item.image === "string" ? item.image : "",
          units: qty,
          revenue: price * qty,
        });
      }
    }
  }
  const topProducts = [...byProduct.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5);

  return {
    totalRevenue,
    revenueLast7Days,
    revenueLast30Days,
    totalOrders: orders.length,
    ordersLast7Days: last7.length,
    ordersLast30Days: last30.length,
    ordersByStatus,
    topProducts,
    customers: customerCount,
    averageOrderValue: counted.length > 0 ? Math.round(totalRevenue / counted.length) : 0,
  };
}

/** All users with their order count + lifetime spend (matched by userId or email). */
export async function getCustomersWithOrders(): Promise<AdminCustomer[]> {
  const [usersCol, orders] = await Promise.all([
    getCollection(COLLECTIONS.users),
    getAllOrders(),
  ]);
  const users = (await usersCol.find({}).sort({ createdAt: -1 }).toArray()) as unknown as RawDoc[];

  const byUserId = new Map<string, { count: number; spent: number }>();
  const byEmail = new Map<string, { count: number; spent: number }>();
  for (const o of orders) {
    if (!isCounted(o)) continue;
    const total = typeof o.total === "number" ? o.total : 0;
    const entryFor = (map: Map<string, { count: number; spent: number }>, key: string) => {
      const entry = map.get(key) ?? { count: 0, spent: 0 };
      entry.count += 1;
      entry.spent += total;
      map.set(key, entry);
    };
    if (typeof o.userId === "string" && o.userId) entryFor(byUserId, o.userId);
    const shipping = o.shipping as Record<string, unknown> | undefined;
    if (shipping && typeof shipping.email === "string" && shipping.email) {
      entryFor(byEmail, shipping.email.toLowerCase());
    }
  }

  return users.map((u) => {
    const id = String(u._id ?? u.id ?? "");
    const email = typeof u.email === "string" ? u.email.toLowerCase() : "";
    const byId = byUserId.get(id);
    const byMail = email ? byEmail.get(email) : undefined;
    // Prefer the userId match; fall back to email (guest orders).
    const match = byId ?? byMail ?? { count: 0, spent: 0 };
    return serializeCustomer(u, match.count, match.spent);
  });
}

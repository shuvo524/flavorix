import type { Metadata } from "next";
import { OrdersTable } from "../_components/orders-table";

export const metadata: Metadata = { title: "Orders" };

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; status?: string }>;
}) {
  const { email } = await searchParams;
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Orders</h1>
        <p className="mt-1 text-sm text-muted">Track, confirm and fulfil customer orders.</p>
      </div>
      <OrdersTable initialEmail={email ?? ""} />
    </div>
  );
}

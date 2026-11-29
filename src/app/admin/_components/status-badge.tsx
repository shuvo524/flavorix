import { Badge } from "@/components/ui/label-badge";
import { ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS } from "@/lib/orders";
import type { OrderStatus, PaymentMethod, PaymentStatus } from "@/lib/types";

const STATUS_VARIANT: Record<OrderStatus, "default" | "beige" | "outline" | "success" | "error"> = {
  pending: "beige",
  confirmed: "outline",
  processing: "default",
  shipped: "default",
  delivered: "success",
  cancelled: "error",
};

const PAYMENT_VARIANT: Record<PaymentStatus, "default" | "beige" | "outline" | "success" | "error"> = {
  pending: "beige",
  paid: "success",
  failed: "error",
  refunded: "outline",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <Badge variant={STATUS_VARIANT[status]}>{ORDER_STATUS_LABELS[status] ?? status}</Badge>;
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const label = status.charAt(0).toUpperCase() + status.slice(1);
  return <Badge variant={PAYMENT_VARIANT[status]}>{label}</Badge>;
}

export function PaymentMethodLabel({ method }: { method: PaymentMethod }) {
  return <span>{PAYMENT_METHOD_LABELS[method] ?? method}</span>;
}

/** Stock badge for the products table. */
export function StockBadge({ stock }: { stock: number }) {
  if (stock <= 0) return <Badge variant="error">Out of stock</Badge>;
  if (stock < 5) return <Badge variant="beige">Low stock ({stock})</Badge>;
  return <Badge variant="success">In stock ({stock})</Badge>;
}

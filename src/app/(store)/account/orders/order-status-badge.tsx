import { ORDER_STATUS_LABELS } from "@/lib/orders";
import type { OrderStatus } from "@/lib/types";
import { Badge } from "@/components/ui/label-badge";

const VARIANT_BY_STATUS: Record<OrderStatus, "default" | "beige" | "outline" | "success" | "error"> = {
  pending: "beige",
  confirmed: "outline",
  processing: "outline",
  shipped: "default",
  delivered: "success",
  cancelled: "error",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <Badge variant={VARIANT_BY_STATUS[status] ?? "outline"}>
      {ORDER_STATUS_LABELS[status] ?? status}
    </Badge>
  );
}

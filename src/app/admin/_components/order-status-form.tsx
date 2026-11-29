"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ORDER_STATUS_LABELS } from "@/lib/orders";
import type { Order, OrderStatus } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label-badge";
import { Textarea } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select-tabs";

const NEXT_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

export function OrderStatusForm({ order }: { order: Order }) {
  const router = useRouter();
  const [status, setStatus] = useState<OrderStatus>(order.status);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const isTerminal = order.status === "delivered" || order.status === "cancelled";

  async function submit() {
    if (status === order.status && !note.trim()) {
      toast.info("Nothing to update.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, note: note.trim() || undefined }),
      });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        const msg =
          data && typeof data === "object" && "error" in data && typeof data.error === "string"
            ? data.error
            : "Could not update the order.";
        toast.error(msg);
        return;
      }
      toast.success(`Order updated to ${ORDER_STATUS_LABELS[status]}.`);
      setNote("");
      router.refresh();
    } catch {
      toast.error("Could not update the order. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4 rounded-lg border border-line bg-card p-4 sm:p-6">
      <h2 className="text-base font-semibold">Update status</h2>
      {isTerminal ? (
        <p className="text-sm text-muted">
          This order is {ORDER_STATUS_LABELS[order.status].toLowerCase()} and can no longer change
          status.
        </p>
      ) : (
        <>
          <div className="space-y-2">
            <Label>Status</Label>
            <Select value={status} onValueChange={(v) => setStatus(v as OrderStatus)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {NEXT_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {ORDER_STATUS_LABELS[s]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {status === "cancelled" && (
              <p className="text-xs text-muted">
                Cancelling restores the ordered quantities back to stock.
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="order-note">Note (optional — saved in the timeline)</Label>
            <Textarea
              id="order-note"
              rows={2}
              placeholder="e.g. Customer asked to delay delivery"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          <Button onClick={() => void submit()} disabled={saving}>
            {saving ? "Saving…" : "Update order"}
          </Button>
        </>
      )}
    </div>
  );
}

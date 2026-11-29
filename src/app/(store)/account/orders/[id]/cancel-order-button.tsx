"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Two-step cancel button: first click arms it, second click confirms. */
export function CancelOrderButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  async function handleCancel() {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    setCancelling(true);
    try {
      const res = await fetch(`/api/orders/${orderId}/cancel`, { method: "POST" });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(data.error ?? "Could not cancel this order.");
        setConfirming(false);
        return;
      }
      toast.success("Order cancelled.");
      router.refresh();
    } catch {
      toast.error("Something went wrong. Please try again.");
      setConfirming(false);
    } finally {
      setCancelling(false);
    }
  }

  return (
    <div className="mt-4 flex flex-wrap gap-2">
      <Button variant="destructive" onClick={handleCancel} disabled={cancelling}>
        {cancelling && <Loader2 className="animate-spin" />}
        {cancelling ? "Cancelling…" : confirming ? "Yes, cancel this order" : "Cancel Order"}
      </Button>
      {confirming && !cancelling && (
        <Button variant="outline" onClick={() => setConfirming(false)}>
          Keep Order
        </Button>
      )}
    </div>
  );
}

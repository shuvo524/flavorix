import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, PackageSearch, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Order Placed",
  description: "Your order has been placed successfully.",
};

/**
 * /checkout/success?order=VL-... — shows the order number straight from
 * the URL and links to order tracking. It deliberately fetches nothing:
 * the track API needs the customer's phone, which this page does not have.
 */
export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const { order } = await searchParams;

  return (
    <div className="mx-auto w-full max-w-lg px-4 py-12 text-center sm:py-20">
      <CheckCircle2 className="mx-auto h-14 w-14 text-success" aria-hidden />
      <h1 className="mt-4 font-display text-2xl font-semibold sm:text-3xl">
        Thank you — your order is placed!
      </h1>
      {order ? (
        <p className="mt-3 text-sm text-muted">
          Order number{" "}
          <span className="font-mono text-base font-semibold text-ink">{order}</span>
          <br />
          Keep this number safe — you will need it (with your phone number) to track your order.
        </p>
      ) : (
        <p className="mt-3 text-sm text-muted">Your order has been received.</p>
      )}

      <div className="mt-8 rounded-lg border border-line bg-card p-5 text-left">
        <h2 className="text-sm font-semibold">What happens next</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-muted">
          <li>We will call you shortly to confirm your order.</li>
          <li>Once confirmed, your order is packed and shipped.</li>
          <li>You can track its status any time from the Track Order page.</li>
        </ol>
      </div>

      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <Button asChild size="lg">
          <Link href="/track-order">
            <PackageSearch /> Track Order
          </Link>
        </Button>
        <Button asChild variant="outline" size="lg">
          <Link href="/products">
            <ShoppingBag /> Continue Shopping
          </Link>
        </Button>
      </div>
    </div>
  );
}

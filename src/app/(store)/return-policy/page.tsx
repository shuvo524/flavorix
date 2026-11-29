import Link from "next/link";
import { brand } from "@/config/brand";

export const metadata = {
  title: "Return Policy",
  description: `How returns and exchanges work at ${brand.name}.`,
};

export default function ReturnPolicyPage() {
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">Return Policy</h1>
      <p className="mt-2 text-sm text-muted">Last updated: 21 November 2026</p>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-ink">7-Day Easy Returns</h2>
        <p className="mt-2.5 text-sm leading-relaxed text-ink/85">
          Changed your mind or picked the wrong size? You can return or exchange any unworn item within 7
          days of delivery — tags attached, in its original condition.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-ink">How To Start a Return</h2>
        <ol className="mt-2.5 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-ink/85">
          <li>
            <Link href="/contact" className="font-medium text-ink underline">
              Contact us
            </Link>{" "}
            with your order number and the item you want to return or exchange.
          </li>
          <li>We will confirm the return and share the return address.</li>
          <li>Pack the item securely and send it back to us.</li>
          <li>
            Once we receive and check the item, we will ship your exchange or process your refund within 3–5
            working days.
          </li>
        </ol>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-ink">Damaged, Defective or Wrong Items</h2>
        <p className="mt-2.5 text-sm leading-relaxed text-ink/85">
          If your item arrives damaged, defective or different from what you ordered, contact us within 48
          hours with a photo. We will arrange a free replacement or a full refund — return shipping is on us.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-ink">Refunds</h2>
        <p className="mt-2.5 text-sm leading-relaxed text-ink/85">
          Refunds go back to your original payment method: bKash/Nagad refunds to your wallet, card refunds
          to your card, and Cash on Delivery orders refunded via bKash/Nagad or bank transfer. Delivery
          charges are refunded only when the return is due to our mistake.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-ink">Items That Cannot Be Returned</h2>
        <p className="mt-2.5 text-sm leading-relaxed text-ink/85">
          Items that have been worn, washed, altered or damaged after delivery cannot be returned. Items
          bought during a final-clearance sale are marked as non-returnable on the product page.
        </p>
      </section>

      <section className="mt-8 rounded-lg border border-line bg-card p-5">
        <h2 className="text-lg font-semibold text-ink">Questions?</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Email{" "}
          <a href={`mailto:${brand.contact.email}`} className="font-medium text-ink underline">
            {brand.contact.email}
          </a>{" "}
          or call {brand.contact.phone} ({brand.contact.hours}).
        </p>
      </section>
    </article>
  );
}

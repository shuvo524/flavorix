import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { brand } from "@/config/brand";
import { formatPrice } from "@/lib/format";

export const metadata = {
  title: "Frequently Asked Questions",
  description: "Answers about shipping, returns, payments, sizes and orders.",
};

const FAQS: { group: string; items: { q: string; a: string }[] }[] = [
  {
    group: "Shipping & Delivery",
    items: [
      {
        q: "How much does delivery cost?",
        a: `Delivery inside Dhaka costs ${formatPrice(brand.delivery.insideDhaka)} and outside Dhaka ${formatPrice(brand.delivery.outsideDhaka)}. Orders over ${formatPrice(brand.delivery.freeShippingThreshold)} ship FREE anywhere in Bangladesh.`,
      },
      {
        q: "How long will my order take?",
        a: "Inside Dhaka: 1–2 working days. Outside Dhaka: 2–4 working days. You can track your order any time from the Track Order page.",
      },
      {
        q: "Do you deliver outside Bangladesh?",
        a: "Not yet — we currently deliver within Bangladesh only.",
      },
    ],
  },
  {
    group: "Orders & Tracking",
    items: [
      {
        q: "How do I track my order?",
        a: "Go to Track Order, enter your order number (e.g. VL-20261121-0042) and the phone number you used at checkout.",
      },
      {
        q: "Can I change or cancel my order?",
        a: "Yes — orders can be cancelled while they are Pending or Confirmed. Once an order is shipped it can no longer be cancelled, but you can return it after delivery.",
      },
      {
        q: "Do I need an account to order?",
        a: "No. Guest checkout is available — you only need your name, phone number and address.",
      },
    ],
  },
  {
    group: "Payments",
    items: [
      {
        q: "Which payment methods do you accept?",
        a: "Cash on Delivery, bKash, Nagad and card payments (via SSLCommerz).",
      },
      {
        q: "Is Cash on Delivery available everywhere?",
        a: "Yes — COD is available across Bangladesh.",
      },
    ],
  },
  {
    group: "Returns & Exchanges",
    items: [
      {
        q: "What is the return policy?",
        a: "You can return or exchange unworn items within 7 days of delivery. See the Return Policy page for the full details.",
      },
      {
        q: "What if I receive a damaged or wrong item?",
        a: "Contact us within 48 hours with a photo and we will arrange a free replacement or refund.",
      },
    ],
  },
  {
    group: "Sizes & Fit",
    items: [
      {
        q: "How do I choose the right size?",
        a: "Every product page has a Size Guide with chest and length measurements. When in doubt, size up for a relaxed fit — and remember, exchanges are free within 7 days.",
      },
      {
        q: "What do kids' sizes like 4-5Y mean?",
        a: "Kids' sizes are age ranges — 4-5Y fits most children aged 4 to 5 years.",
      },
    ],
  },
];

export default function FaqPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">Frequently Asked Questions</h1>
      <p className="mt-2 text-sm text-muted sm:text-base">
        Everything about shipping, orders, payments, returns and sizes. Still stuck?{" "}
        <Link href="/contact" className="font-medium text-ink underline">
          Contact us
        </Link>
        .
      </p>

      {FAQS.map((group) => (
        <section key={group.group} aria-label={group.group} className="mt-10">
          <h2 className="text-lg font-semibold text-ink">{group.group}</h2>
          <div className="mt-3 divide-y divide-line rounded-lg border border-line bg-card">
            {group.items.map((item) => (
              <details key={item.q} className="group px-4 py-3 sm:px-5 sm:py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium text-ink sm:text-base">
                  {item.q}
                  <ChevronDown className="h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-180" />
                </summary>
                <p className="pt-2.5 text-sm leading-relaxed text-muted">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

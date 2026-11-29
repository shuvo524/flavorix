import { brand } from "@/config/brand";

export const metadata = {
  title: "Terms of Service",
  description: `The terms that govern shopping at ${brand.name}.`,
};

const SECTIONS: { heading: string; body: string[] }[] = [
  {
    heading: "1. About These Terms",
    body: [
      `These terms govern your use of the ${brand.name} online store. By placing an order, you agree to them. If you do not agree, please do not use the store.`,
    ],
  },
  {
    heading: "2. Products & Prices",
    body: [
      "We work hard to show accurate photos, descriptions and prices. Colours may vary slightly between screens and real fabric. Prices are in Bangladeshi Taka (BDT) and include all applicable taxes. Prices may change; the price at checkout is the price you pay.",
      "If a product becomes unavailable after you order, we will contact you promptly to offer a replacement or a full refund.",
    ],
  },
  {
    heading: "3. Orders & Payment",
    body: [
      "An order is confirmed once we accept it — you will receive an order number. We accept Cash on Delivery, bKash, Nagad and card payments. For prepaid orders, your order ships after payment is confirmed.",
      "We may cancel an order (with a full refund) if the item is out of stock, the price was listed in error, or we cannot verify your details.",
    ],
  },
  {
    heading: "4. Delivery",
    body: [
      "Delivery times are estimates: 1–2 working days inside Dhaka, 2–4 working days elsewhere in Bangladesh. Delays caused by weather, strikes or courier issues are outside our control, but we will keep you updated.",
    ],
  },
  {
    heading: "5. Returns & Refunds",
    body: [
      "See our Return Policy page for the full rules. In short: unworn items can be returned or exchanged within 7 days of delivery.",
    ],
  },
  {
    heading: "6. Accounts",
    body: [
      "You are responsible for keeping your account password safe and for all activity under your account. Tell us immediately if you suspect unauthorised use.",
    ],
  },
  {
    heading: "7. Fair Use",
    body: [
      "Do not misuse the store — no automated scraping, no attempts to disrupt the service, and no fraudulent orders. We may suspend accounts that break these terms.",
    ],
  },
  {
    heading: "8. Changes & Contact",
    body: [
      `We may update these terms from time to time; the version on this page is the current one. Questions? Email ${brand.contact.email}.`,
    ],
  },
];

export default function TermsPage() {
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">Terms of Service</h1>
      <p className="mt-2 text-sm text-muted">Last updated: 21 November 2026</p>
      {SECTIONS.map((s) => (
        <section key={s.heading} className="mt-8">
          <h2 className="text-lg font-semibold text-ink">{s.heading}</h2>
          {s.body.map((p, i) => (
            <p key={i} className="mt-2.5 text-sm leading-relaxed text-ink/85">
              {p}
            </p>
          ))}
        </section>
      ))}
    </article>
  );
}

import { brand } from "@/config/brand";

export const metadata = {
  title: "Privacy Policy",
  description: `How ${brand.name} collects, uses and protects your personal information.`,
};

const SECTIONS: { heading: string; body: string[] }[] = [
  {
    heading: "1. Information We Collect",
    body: [
      "When you shop with us we collect the details needed to fulfil your order: your name, phone number, email address, delivery address and order history. If you create an account, we also store your login credentials (securely hashed) and saved addresses.",
      "We also collect basic technical information when you browse the site, such as your device type and pages visited, to keep the store fast and reliable.",
    ],
  },
  {
    heading: "2. How We Use Your Information",
    body: [
      "Your information is used to process and deliver orders, provide order tracking and customer support, send order updates, and — only if you subscribe — send newsletters and offers. We never sell your personal information to anyone.",
    ],
  },
  {
    heading: "3. Payments",
    body: [
      "Card payments are processed by SSLCommerz; bKash and Nagad payments are processed through their own systems. We never see or store your full card number or mobile banking PIN.",
    ],
  },
  {
    heading: "4. Cookies & Local Storage",
    body: [
      "We use local storage in your browser to remember your cart, wishlist, recent searches and recently viewed products. This data stays on your device and is never sent to our servers except as part of an order you place.",
    ],
  },
  {
    heading: "5. Your Rights",
    body: [
      "You can ask us at any time what personal information we hold about you, request corrections, or ask us to delete your account and order history (where no legal record-keeping duty applies).",
    ],
  },
  {
    heading: "6. Contact",
    body: [
      `Questions about this policy? Email us at ${brand.contact.email} or call ${brand.contact.phone}.`,
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">Privacy Policy</h1>
      <p className="mt-2 text-sm text-muted">Last updated: 21 November 2026</p>
      <p className="mt-6 text-sm leading-relaxed text-ink/85 sm:text-base">
        {brand.name} (&ldquo;we&rdquo;, &ldquo;us&rdquo;) respects your privacy. This policy explains what we
        collect when you shop at {brand.name} and how we use it.
      </p>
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

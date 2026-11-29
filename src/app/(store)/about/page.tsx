import Link from "next/link";
import Image from "next/image";
import { Heart, Leaf, ShieldCheck, Truck } from "lucide-react";
import { brand } from "@/config/brand";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "About Us",
  description: `The story behind ${brand.name} — fresh food, honest prices, delivered hot across Bangladesh.`,
};

const VALUES = [
  {
    icon: Heart,
    title: "Cooked With Care",
    text: "Every dish is made fresh to order — real ingredients, generous portions, food you will actually crave again.",
  },
  {
    icon: Leaf,
    title: "Honest Quality",
    text: "Fresh ingredients at fair prices. No inflated markups, no mystery shortcuts.",
  },
  {
    icon: Truck,
    title: "Fast Nationwide Delivery",
    text: "Cash on Delivery across Bangladesh, with free delivery on orders over ৳1,000.",
  },
  {
    icon: ShieldCheck,
    title: "Made Right, Or Remade",
    text: "Wrong order or a problem with your food? Tell us and we will make it right, no questions asked.",
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mx-auto max-w-3xl text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-muted">{brand.tagline}</p>
        <h1 className="mt-3 font-display text-3xl font-bold text-ink sm:text-4xl">About {brand.name}</h1>
        <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">
          {brand.name} started with a simple idea: great food should not cost a fortune. We cook
          burgers, pizza, pasta, biriyani and more — dishes that taste great, feel generous and keep you coming back — and
          deliver them to your door anywhere in Bangladesh.
        </p>
      </div>

      <div className="relative mx-auto mt-10 aspect-[16/9] w-full max-w-4xl overflow-hidden rounded-lg sm:aspect-[21/9]">
        <Image
          src={brand.featuredCollection.image}
          alt={brand.featuredCollection.imageAlt}
          fill
          sizes="(max-width: 1024px) 100vw, 896px"
          className="object-cover"
        />
      </div>

      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {VALUES.map((v) => (
          <div key={v.title} className="rounded-lg border border-line bg-card p-5 shadow-card">
            <v.icon className="h-6 w-6 text-ink" aria-hidden />
            <h2 className="mt-3 text-base font-semibold text-ink">{v.title}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">{v.text}</p>
          </div>
        ))}
      </div>

      <div className="mx-auto mt-12 max-w-3xl rounded-lg border border-line bg-card p-6 text-center sm:p-8">
        <h2 className="font-display text-2xl font-bold text-ink">Our Promise</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
          What you see is what you get — real photos, real prices, real delivery times. If anything falls
          short, our team is one message away at{" "}
          <a href={`mailto:${brand.contact.email}`} className="font-medium text-ink underline">
            {brand.contact.email}
          </a>
          .
        </p>
        <Button size="lg" asChild className="mt-6">
          <Link href="/products">Explore The Menu</Link>
        </Button>
      </div>
    </div>
  );
}

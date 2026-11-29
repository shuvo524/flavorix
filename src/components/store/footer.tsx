import Link from "next/link";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { brand } from "@/config/brand";
import { FacebookIcon, InstagramIcon, YoutubeIcon } from "@/components/store/social-icons";

const SHOP_LINKS = [
  { label: "Burgers", href: "/products?category=burgers" },
  { label: "Pizza", href: "/products?category=pizza" },
  { label: "Pasta", href: "/products?category=pasta" },
  { label: "Best Sellers", href: "/collections/best-sellers" },
];

const INFO_LINKS = [
  { label: "About Us", href: "/about" },
  { label: "Contact", href: "/contact" },
  { label: "FAQ", href: "/faq" },
  { label: "Delivery Info", href: "/faq" },
];

const SERVICE_LINKS = [
  { label: "Track Your Order", href: "/track-order" },
  { label: "Return Policy", href: "/return-policy" },
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Terms of Service", href: "/terms" },
];

/** Dark footer — text wordmark (no logo PNG yet for Flavorix). */
export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-card text-white">
      <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-5">
          {/* Brand + contact */}
          <div className="lg:col-span-2">
            <Link
              href="/"
              className="inline-block font-display text-2xl font-bold tracking-[0.18em] text-white"
              aria-label={`${brand.name} — home`}
            >
              {brand.name}
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/70">{brand.tagline}</p>
            <ul className="mt-5 space-y-2.5 text-sm text-white/80">
              <li className="flex min-w-0 items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-beige" aria-hidden />
                <span className="break-words">{brand.contact.address}</span>
              </li>
              <li className="flex min-w-0 items-center gap-2">
                <Phone className="h-4 w-4 shrink-0 text-beige" aria-hidden />
                <a href={`tel:${brand.contact.phone.replace(/[\s-]/g, "")}`} className="break-words hover:underline">
                  {brand.contact.phone}
                </a>
              </li>
              <li className="flex min-w-0 items-center gap-2">
                <Mail className="h-4 w-4 shrink-0 text-beige" aria-hidden />
                <a href={`mailto:${brand.contact.email}`} className="break-all hover:underline">
                  {brand.contact.email}
                </a>
              </li>
              <li className="flex min-w-0 items-start gap-2">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-beige" aria-hidden />
                <span>{brand.contact.hours}</span>
              </li>
            </ul>
          </div>

          {/* Link columns */}
          <nav aria-label="Menu">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Menu</h3>
            <ul className="mt-4 space-y-2.5">
              {SHOP_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm text-white/70 transition hover:text-white">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Information">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Information</h3>
            <ul className="mt-4 space-y-2.5">
              {INFO_LINKS.map((link) => (
                <li key={link.href + link.label}>
                  <Link href={link.href} className="text-sm text-white/70 transition hover:text-white">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Customer service">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Customer Service</h3>
            <ul className="mt-4 space-y-2.5">
              {SERVICE_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm text-white/70 transition hover:text-white">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-white/15 pt-6 sm:flex-row">
          <p className="text-center text-xs text-white/60 sm:text-left">
            © {year} {brand.name}. All rights reserved. Cash on Delivery available across Bangladesh.
          </p>
          <div className="flex items-center gap-2">
            <a
              href={brand.social.facebook}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white/80 transition hover:border-beige hover:text-beige"
            >
              <FacebookIcon className="h-4 w-4" />
            </a>
            <a
              href={brand.social.instagram}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white/80 transition hover:border-beige hover:text-beige"
            >
              <InstagramIcon className="h-4 w-4" />
            </a>
            <a
              href={brand.social.youtube}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="YouTube"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white/80 transition hover:border-beige hover:text-beige"
            >
              <YoutubeIcon className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

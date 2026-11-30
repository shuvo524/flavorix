"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { ChevronDown, Heart, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { brand } from "@/config/brand";
import { useCartStore, useWishlistStore } from "@/lib/stores";
import { useSession } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { SearchOverlay } from "@/components/store/search-overlay";
import { useMounted } from "@/components/store/use-mounted";
import { cn } from "@/lib/utils";

const ANNOUNCEMENT_KEY = "flavorix-announcement-dismissed";

/** Announcement dismissal as an external store so the bar renders
 *  identically on server and client (not dismissed during SSR). */
const announcementListeners = new Set<() => void>();

function subscribeAnnouncement(listener: () => void): () => void {
  announcementListeners.add(listener);
  return () => {
    announcementListeners.delete(listener);
  };
}

function getAnnouncementDismissed(): boolean {
  try {
    return localStorage.getItem(ANNOUNCEMENT_KEY) === "1";
  } catch {
    return false;
  }
}

function dismissAnnouncement() {
  try {
    localStorage.setItem(ANNOUNCEMENT_KEY, "1");
  } catch {
    // Dismissal persistence is a nice-to-have.
  }
  announcementListeners.forEach((listener) => listener());
}

const DESKTOP_NAV = [
  { label: "Home", href: "/" },
  { label: "Menu", href: "/menu" },
  { label: "Reserve a Table", href: "/reservations" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

const COLLECTION_LINKS = [
  { label: "Full Menu", href: "/products" },
  { label: "Burgers", href: "/products?category=burgers" },
  { label: "Pizza", href: "/products?category=pizza" },
  { label: "Pasta", href: "/products?category=pasta" },
  { label: "Biriyani", href: "/products?category=biriyani" },
  { label: "Best Sellers", href: "/collections/best-sellers" },
  { label: "New Arrivals", href: "/collections/new-arrivals" },
];

const MOBILE_NAV = [
  { label: "Home", href: "/" },
  { label: "Menu", href: "/menu" },
  { label: "Reserve a Table", href: "/reservations" },
  { label: "Burgers", href: "/products?category=burgers" },
  { label: "Pizza", href: "/products?category=pizza" },
  { label: "Best Sellers", href: "/collections/best-sellers" },
  { label: "New Arrivals", href: "/collections/new-arrivals" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

/** Storefront header: announcement bar + sticky nav + mobile drawer + search. */
export function Header() {
  const pathname = usePathname();
  const mounted = useMounted();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { data: session } = useSession();

  const cartItems = useCartStore((s) => s.items);
  const wishlistIds = useWishlistStore((s) => s.ids);
  const cartCount = cartItems.reduce((n, i) => n + i.quantity, 0);
  const wishlistCount = wishlistIds.length;

  const announcementDismissed = useSyncExternalStore(
    subscribeAnnouncement,
    getAnnouncementDismissed,
    () => false,
  );
  const announcementVisible = brand.announcement.enabled && !announcementDismissed;

  return (
    <>
      {announcementVisible && (
        <div className="gradient-sun relative px-10 py-2 text-center text-xs font-semibold tracking-wide text-amber-950">
          {brand.announcement.text}
          {brand.announcement.dismissible && (
            <button
              type="button"
              onClick={dismissAnnouncement}
              aria-label="Dismiss announcement"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-amber-900/70 transition hover:text-amber-950"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-2 px-4 sm:px-6">
          {/* Mobile hamburger */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="shrink-0 lg:hidden"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </Button>

          {/* Wordmark — gradient text on the light header. */}
          <Link
            href="/"
            className="gradient-sun-text min-w-0 shrink-0 font-display text-xl font-bold tracking-[0.18em] sm:text-2xl"
            aria-label={`${brand.name} — home`}
          >
            {brand.name}
          </Link>

          {/* Desktop nav */}
          <nav aria-label="Primary" className="ml-6 hidden items-center gap-6 lg:flex">
            {DESKTOP_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "text-sm font-medium transition hover:text-muted",
                  pathname === item.href ? "text-ink underline underline-offset-4" : "text-ink/80",
                )}
              >
                {item.label}
              </Link>
            ))}
            <div className="group relative">
              <button
                type="button"
                className="flex items-center gap-1 text-sm font-medium text-ink/80 transition hover:text-muted"
                aria-haspopup="true"
                aria-expanded="false"
              >
                Categories
                <ChevronDown className="h-3.5 w-3.5 transition-transform group-hover:rotate-180 group-focus-within:rotate-180" />
              </button>
              <div className="invisible absolute left-0 top-full z-50 w-48 translate-y-1 pt-2 opacity-0 transition-all group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
                <ul className="rounded-lg border border-line bg-card py-2 shadow-lift">
                  {COLLECTION_LINKS.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className="block px-4 py-2 text-sm text-ink transition hover:bg-paper"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </nav>

          {/* Icons */}
          <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
            >
              <Search className="h-5 w-5" />
            </Button>
            <Link href={session?.user ? "/account" : "/login"} aria-label="Account">
              <Button type="button" variant="ghost" size="icon" className="hidden sm:inline-flex" asChild>
                <span>
                  <User className="h-5 w-5" />
                </span>
              </Button>
            </Link>
            <Link href="/wishlist" aria-label={`Wishlist${mounted && wishlistCount > 0 ? `, ${wishlistCount} items` : ""}`} className="relative">
              <Button type="button" variant="ghost" size="icon" className="hidden sm:inline-flex" asChild>
                <span>
                  <Heart className="h-5 w-5" />
                </span>
              </Button>
              {mounted && wishlistCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 hidden h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-black sm:flex">
                  {wishlistCount > 99 ? "99+" : wishlistCount}
                </span>
              )}
            </Link>
            <Link href="/cart" aria-label={`Cart${mounted && cartCount > 0 ? `, ${cartCount} items` : ""}`} className="relative">
              <Button type="button" variant="ghost" size="icon" asChild>
                <span>
                  <ShoppingBag className="h-5 w-5" />
                </span>
              </Button>
              {mounted && cartCount > 0 && (
                <motion.span
                  key={cartCount}
                  initial={{ scale: 1.6 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 500, damping: 15 }}
                  className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-black"
                >
                  {cartCount > 99 ? "99+" : cartCount}
                </motion.span>
              )}
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile drawer menu */}
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="flex w-[85vw] max-w-xs flex-col p-0">
          <SheetHeader className="border-b border-line px-5 py-4">
            <SheetTitle className="font-display text-xl font-bold tracking-[0.18em]">
              {brand.name}
            </SheetTitle>
          </SheetHeader>
          <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-2 py-4">
            <ul className="space-y-1">
              {MOBILE_NAV.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className={cn(
                      "block rounded-md px-3 py-2.5 text-base font-medium transition hover:bg-paper",
                      pathname === item.href ? "bg-paper text-ink" : "text-ink/80",
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="border-t border-line px-5 py-4">
            <Link
              href={session?.user ? "/account" : "/login"}
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2 text-sm font-medium text-ink"
            >
              <User className="h-4 w-4" />
              {session?.user ? "My Account" : "Sign In / Register"}
            </Link>
            <Link
              href="/wishlist"
              onClick={() => setMenuOpen(false)}
              className="mt-3 flex items-center gap-2 text-sm font-medium text-ink"
            >
              <Heart className="h-4 w-4" />
              Wishlist{mounted && wishlistCount > 0 ? ` (${wishlistCount})` : ""}
            </Link>
          </div>
        </SheetContent>
      </Sheet>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}

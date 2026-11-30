"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  CalendarCheck,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Package,
  ShoppingBag,
  Star,
  Store,
  Users,
} from "lucide-react";
import { brand } from "@/config/brand";
import { signOut } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/products", label: "Foods", icon: Package, exact: false },
  { href: "/admin/reservations", label: "Reservations", icon: CalendarCheck, exact: false },
  { href: "/admin/reviews", label: "Reviews", icon: Star, exact: false },
  { href: "/admin/categories", label: "Categories", icon: FolderTree, exact: false },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag, exact: false },
  { href: "/admin/customers", label: "Customers", icon: Users, exact: false },
  { href: "/admin/marketing", label: "Marketing", icon: Megaphone, exact: false },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3, exact: false },
];

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-1" aria-label="Admin navigation">
      {NAV.map(({ href, label, icon: Icon, exact }) => {
        const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
              active ? "gradient-sun font-semibold text-amber-950 shadow-sm" : "text-white/70 hover:bg-card/5 hover:text-white",
            )}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function SignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="ghost"
      className="w-full justify-start text-white/70 hover:bg-card/5 hover:text-white"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await signOut();
        router.push("/login");
        router.refresh();
      }}
    >
      <LogOut className="h-4 w-4" aria-hidden />
      Sign out
    </Button>
  );
}

/**
 * Admin shell: dark sidebar on desktop, a slide-in sheet on mobile.
 * No storefront header/footer — the admin is fully separate.
 */
export function AdminShell({
  children,
  userName,
  userEmail,
}: {
  children: ReactNode;
  userName: string;
  userEmail: string;
}) {
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <div className="min-h-screen bg-paper lg:flex">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-night text-white lg:flex">
        <Link href="/admin" className="flex items-center gap-3 px-5 pb-5 pt-6">
          <span
            aria-hidden
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm gradient-sun font-display text-lg font-bold text-amber-950"
          >
            F
          </span>
          <span className="font-display text-xl tracking-wide">{brand.name}</span>
        </Link>
        <div className="flex-1 overflow-y-auto px-3">
          <NavLinks />
        </div>
        <div className="border-t border-white/10 p-3">
          <p className="truncate px-3 pb-1 text-xs text-white/50">{userName || userEmail}</p>
          <SignOutButton />
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        {/* Top bar */}
        <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-line bg-card px-4 sm:px-6">
          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open admin menu">
                <Menu className="h-5 w-5" aria-hidden />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="flex w-72 flex-col bg-night p-0 text-white">
              <SheetHeader className="px-5 pb-4 pt-6">
                <SheetTitle className="flex items-center gap-3 text-left text-white">
                  <span
                    aria-hidden
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm gradient-sun font-display text-base font-bold text-amber-950"
                  >
                    F
                  </span>
                  <span className="font-display text-lg tracking-wide">{brand.name}</span>
                </SheetTitle>
              </SheetHeader>
              <div className="flex-1 overflow-y-auto px-3">
                <NavLinks onNavigate={() => setSheetOpen(false)} />
              </div>
              <div className="border-t border-white/10 p-3">
                <SignOutButton />
              </div>
            </SheetContent>
          </Sheet>

          <span className="font-display text-lg tracking-wide lg:hidden">{brand.name} Admin</span>
          <span className="hidden text-sm font-medium text-muted lg:block">Admin Dashboard</span>

          <div className="ml-auto flex items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link href="/">
                <Store className="h-4 w-4" aria-hidden />
                View store
              </Link>
            </Button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">{children}</main>
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Heart, MapPin, Package, UserRound } from "lucide-react";
import { requireUser } from "@/lib/require-admin";
import { EditProfileForm } from "./edit-profile-form";
import { SignOutButton } from "./sign-out-button";

export const metadata: Metadata = {
  title: "My Account",
  description: "Manage your profile and view your orders.",
};

const QUICK_LINKS = [
  { href: "/account/orders", label: "My Orders", description: "View and track your orders", icon: Package },
  { href: "/wishlist", label: "Wishlist", description: "Products you saved for later", icon: Heart },
] as const;

export default async function AccountPage() {
  const user = await requireUser();
  const { role, phone } = user as typeof user & { role?: string; phone?: string };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold sm:text-3xl">My Account</h1>
          <p className="mt-1 text-sm text-muted">Welcome back, {user.name}.</p>
        </div>
        <SignOutButton />
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {/* Profile */}
        <section className="rounded-lg border border-line bg-card p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <UserRound className="h-5 w-5" /> Profile
          </h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Name</dt>
              <dd className="text-right font-medium">{user.name}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Email</dt>
              <dd className="break-all text-right font-medium">{user.email}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Phone</dt>
              <dd className="text-right font-medium">{phone || "Not set"}</dd>
            </div>
            {role && (
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Role</dt>
                <dd className="text-right font-medium capitalize">{role}</dd>
              </div>
            )}
          </dl>

          <div className="mt-5 border-t border-line pt-5">
            <h3 className="text-sm font-semibold">Edit profile</h3>
            <EditProfileForm initialName={user.name} initialPhone={phone ?? ""} />
          </div>
        </section>

        {/* Quick links + addresses placeholder */}
        <div className="space-y-6">
          <section className="rounded-lg border border-line bg-card p-5 sm:p-6">
            <h2 className="text-base font-semibold">Quick links</h2>
            <ul className="mt-4 space-y-3">
              {QUICK_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="flex items-center gap-3 rounded-md border border-line px-4 py-3 transition-colors hover:bg-paper"
                  >
                    <link.icon className="h-5 w-5 shrink-0" />
                    <span>
                      <span className="block text-sm font-medium">{link.label}</span>
                      <span className="block text-xs text-muted">{link.description}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-lg border border-line bg-card p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <MapPin className="h-5 w-5" /> Saved addresses
            </h2>
            <p className="mt-2 text-sm text-muted">
              Saved addresses are coming soon. For now, your shipping address is collected at
              checkout for each order.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

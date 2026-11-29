import type { Metadata } from "next";
import type { ReactNode } from "react";
import { brand } from "@/config/brand";
import { requireAdmin } from "@/lib/require-admin";
import { AdminShell } from "./_components/admin-shell";

export const metadata: Metadata = {
  title: `Admin | ${brand.name}`,
  description: `Admin dashboard for ${brand.name}.`,
  robots: { index: false, follow: false },
};

/**
 * Admin layout: server-side guard (non-admins are redirected away by
 * requireAdmin) + the dark-sidebar shell. No storefront chrome here.
 */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireAdmin();
  return (
    <AdminShell userName={user.name ?? ""} userEmail={user.email}>
      {children}
    </AdminShell>
  );
}

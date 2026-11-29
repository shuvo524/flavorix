import type { ReactNode } from "react";
import { Header } from "@/components/store/header";
import { Footer } from "@/components/store/footer";

/** Storefront shell: Header + page content + Footer. Admin + auth pages
 *  live outside this group so they never inherit the store chrome. */
export default function StoreLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

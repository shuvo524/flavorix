import type { Metadata } from "next";
import { Inter, DM_Sans, Playfair_Display } from "next/font/google";
import { brand } from "@/config/brand";
import { Providers } from "@/components/providers";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans", display: "swap" });
const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: brand.seo.title,
    template: `%s | ${brand.name}`,
  },
  description: brand.seo.description,
  metadataBase: new URL(brand.seo.siteUrl),
  openGraph: {
    type: "website",
    siteName: brand.name,
    title: brand.seo.title,
    description: brand.seo.description,
  },
};

/**
 * Root layout: fonts + providers only. Page chrome lives in the route
 * groups so the admin dashboard stays fully separate (Blueprint §13):
 * - src/app/(store)/layout.tsx — Header + Footer for the storefront
 * - src/app/admin/layout.tsx  — Admin sidebar layout, no store chrome
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  // suppressHydrationWarning: some browser extensions inject attributes
  // (e.g. bis_skin_checked, bis_register) into the DOM before React hydrates,
  // which otherwise logs a hydration-mismatch error on every page. The site
  // itself renders identically on server and client; this only silences the
  // noise from those injected attributes.
  return (
    <html
      lang="en"
      className={`${inter.variable} ${dmSans.variable} ${playfair.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen" suppressHydrationWarning>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

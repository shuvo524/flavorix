import type { MetadataRoute } from "next";
import { brand } from "@/config/brand";

/**
 * robots.txt: all crawlers are allowed on the storefront; the admin
 * area, API routes and account pages are kept out of search results.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin/", "/api/", "/account/", "/checkout/"],
      },
    ],
    sitemap: `${brand.seo.siteUrl.replace(/\/$/, "")}/sitemap.xml`,
  };
}

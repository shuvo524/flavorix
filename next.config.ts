import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components (Next 16's new static-by-default model) is OFF:
  // this store uses the previous caching model instead — ISR pages
  // (revalidate: 60) + unstable_cache for DB queries with on-demand
  // revalidation from admin mutations (see src/lib/queries.ts and
  // src/lib/revalidate.ts). That combination is the previous model's
  // documented way to cache database reads.
  cacheComponents: false,
  // Don't advertise the framework in response headers.
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      // Cloudinary (admin-uploaded product images + migrated seed photos)
      { protocol: "https", hostname: "res.cloudinary.com" },
    ],
  },
  // Security headers on every response. No Content-Security-Policy
  // yet — it needs a tested allow-list (Cloudinary, Google sign-in,
  // SSLCommerz, inline Tailwind styles) and is a separate change.
  async headers() {
    const securityHeaders = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      // HSTS in production only — on localhost it would pin HTTPS for
      // a dev server that serves plain HTTP.
      ...(process.env.NODE_ENV === "production"
        ? [
            {
              key: "Strict-Transport-Security",
              value: "max-age=63072000; includeSubDomains; preload",
            },
          ]
        : []),
    ];
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // Keep the build strict: type errors fail the build. (Next 16 removed
  // the `eslint` key from NextConfig — lint runs via `npm run lint`.)
  typescript: { ignoreBuildErrors: false },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

# Flavorix — Restaurant & Café

A full-stack restaurant & café platform built with **Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, MongoDB (native driver — no Mongoose), Better Auth, Zustand, TanStack Query and Zod**. Payments via **SSLCommerz** plus Cash on Delivery, bKash and Nagad. Image uploads via **Cloudinary** with a local fallback.

> **GitHub:** https://github.com/shuvo524/flavorix — first push is done by Shuvo from VS Code (SSH push from the VM does not work).

> **White-label:** every brand-specific string and image lives in one config file (`src/config/brand.ts`) and one seed file (`src/lib/seed-data.ts`).

## What it includes

- **Storefront** — homepage (hero, food categories, best sellers, chef's special, promo, reviews), menu listing with filters (`/products`, aliases `/menu` and `/foods`), food details with portion selection, search, cart, wishlist, checkout (COD / bKash / Nagad / card), order tracking, account pages.
- **Admin dashboard (`/admin`)** — overview (revenue, orders, customers, foods, recent orders, best sellers, 7-day sales), food CRUD with multi-image upload, category CRUD, order management with status timeline, customers with order history, marketing (coupons, homepage banners, newsletter subscribers), analytics.
- **Payments** — SSLCommerz sandbox/live integration with server-side transaction validation (success / fail / cancel / IPN). When SSLCommerz is not configured, checkout degrades gracefully to COD + bKash/Nagad.
- **SEO** — dynamic metadata, `sitemap.xml`, `robots.txt`, SEO-friendly slugs.

## Phase 1 status (2026-11-30)

Scaffolded from the proven VÉLORA template as a **single Next.js full-stack app** (no separate Express backend, per Shuvo's decision). Rebranded: dark theme (#0B0B0B / #151515, accent #F5B85B), Flavorix copy, 12 food categories, 24-food seed file. Production build passes with no `.env.local`.

**Still to do (Phase 2):** real food photos (Unsplash/Pexels → Cloudinary `flavorix/foods`), run `npm run seed` against Atlas, table reservations, reviews UI, food-type remodel (spice level / extras / prep time replacing size/colour), admin labels, Vercel deploy.

## Quick start

### Prerequisites

- Node.js 20+ and npm
- A MongoDB database — [MongoDB Atlas](https://www.mongodb.com/atlas) (free tier works) or a local `mongod`

### 1. Install

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
# Fill in MONGODB_URI, BETTER_AUTH_SECRET, BETTER_AUTH_URL.
# Cloudinary + SSLCommerz are optional — see .env.example.
```

### 3. Seed (needs MONGODB_URI)

```bash
npm run seed
# Demo admin: admin@flavorix.com / Admin123 — change after first login.
# Demo customer: customer@flavorix.com / Customer123
```

### 4. Run

```bash
npm run dev
# http://localhost:3000
```

## Deploy

Vercel (Next.js) + MongoDB Atlas + Cloudinary. Set the same env vars in Vercel, then update `brand.seo.siteUrl` in `src/config/brand.ts` to the live domain. Never commit `.env.local`.

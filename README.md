# Flavorix — Restaurant & Café

A full-stack restaurant & café platform built with **Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, MongoDB (native driver — no Mongoose), Better Auth, Zustand, TanStack Query and Zod**. Payments via **SSLCommerz** plus Cash on Delivery, bKash and Nagad. Image uploads via **Cloudinary** with a local fallback.

> **GitHub:** https://github.com/shuvo524/flavorix — first push is done by Shuvo from VS Code (SSH push from the VM does not work).

> **White-label:** every brand-specific string and image lives in one config file (`src/config/brand.ts`) and one seed file (`src/lib/seed-data.ts`).

## What it includes

- **Storefront** — homepage (hero, food categories, best sellers, chef's special, promo, reviews), menu listing with filters (`/products`, aliases `/menu` and `/foods`), food details with portion selection, search, cart, wishlist, checkout (COD / bKash / Nagad / card), order tracking, account pages.
- **Admin dashboard (`/admin`)** — overview (revenue, orders, customers, foods, recent orders, best sellers, 7-day sales), food CRUD with multi-image upload, category CRUD, order management with status timeline, customers with order history, marketing (coupons, homepage banners, newsletter subscribers), analytics.
- **Payments** — SSLCommerz sandbox/live integration with server-side transaction validation (success / fail / cancel / IPN). When SSLCommerz is not configured, checkout degrades gracefully to COD + bKash/Nagad.
- **SEO** — dynamic metadata, `sitemap.xml`, `robots.txt`, SEO-friendly slugs.

## Phase 2 status (2026-11-30)

All Phase 2 code is done and verified locally (build passes, smoke-tested against a local MongoDB — see below):

- **Real food photos** — 41 real Pexels photographs (29 unique + 12 same-category copies) in `public/foods/`, served locally; sources + Pexels licence in `~/workspace/flavorix/images/SOURCES.md`. Cloudinary upload is still pending — run `npm run images:migrate` once credentials are set, then `npm run seed` again to rewrite image URLs to Cloudinary.
- **Food remodel** — portions (Regular/Large), spice level (mild/medium/hot), extras (Extra Cheese +50, Extra Topping +60, …), prep time. Server re-computes prices from the DB on cart-validate and order-create; extras change the total.
- **Table reservations** — customer page `/reservations` (date/time/guest booking, my-reservations list with cancel) + admin management at `/admin/reservations`; capacity is 8 bookings per date+time slot (9th booking is rejected with 409).
- **Reviews** — food detail page shows reviews + a write form only for customers with a DELIVERED order containing that food (one review per customer per food, 409 on duplicate); admin can list/delete at `/admin/reviews`. Ratings are recomputed from stored reviews.
- **Admin labels** — "Products" renamed to "Foods" in nav/headings/buttons; `/api/foods` alias added (internal `/api/products` still works).

**Still to do (needs Shuvo in the morning):** run `npm run seed` against the Atlas `flavorix` database, upload images to Cloudinary (`npm run images:migrate`, then re-seed), set the Vercel env vars, `git push`, deploy to Vercel. SSLCommerz still has no credentials — sandbox placeholders only.

## Morning steps for Shuvo (2026-11-30 — Phase 3 QA passed, ready to push)

Do these in order. Everything below is copy-paste ready.

1. Push from VS Code (do NOT push from the VM — SSH push fails there):
```bash
git push -u origin main
```
Repo: https://github.com/shuvo524/flavorix — first push, no commits exist on GitHub yet.

2. On your PC, copy the env template and fill it in:
```bash
cp .env.example .env.local
```
Fill in `.env.local`:
- `MONGODB_URI` — your Atlas connection string, database `flavorix` (reuse the VÉLORA cluster, new database name only).
- `BETTER_AUTH_SECRET` — generate one: `openssl rand -base64 32` (locally use any random string; production must be a fresh random secret).
- `BETTER_AUTH_URL` and `NEXT_PUBLIC_APP_URL` — `http://localhost:3000` for local, then the live Vercel URL after deploy.
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — reuse the `em8sueov` account.
- SSLCommerz is optional for now — leave empty and checkout uses COD + bKash/Nagad. Add sandbox keys later to test card payment.

3. Seed the Atlas database:
```bash
npm run seed
```
Demo admin: `admin@flavorix.com` / `Admin123`. Demo customer: `customer@flavorix.com` / `Customer123`.

4. Upload the food photos to Cloudinary, then re-seed so image URLs point to Cloudinary:
```bash
npm run images:migrate
npm run seed
```

5. Deploy on Vercel: import `shuvo524/flavorix`, set the SAME env vars from step 2 in Vercel (project settings → Environment Variables), deploy, then update `BETTER_AUTH_URL` and `NEXT_PUBLIC_APP_URL` to the live domain and redeploy. Also update `brand.seo.siteUrl` in `src/config/brand.ts` to the live domain.

6. Change both demo passwords right after first login (admin account page → password, or via the admin dashboard). Never use `Admin123` / `Customer123` on the live site.

7. Quick live check: open the homepage, open `/products`, add a Classic Burger (Large + Extra Cheese = ৳479), place a COD test order, check it appears in `/admin/orders`, and confirm a table reservation works at `/reservations`.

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

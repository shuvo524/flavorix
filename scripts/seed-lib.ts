/**
 * Shared seeding logic for `npm run seed` (seed.ts, real MongoDB from
 * MONGODB_URI) and `npm run seed:memory` (seed-memory.ts, in-memory
 * server). `runSeed(uri)` clears the seeded collections, inserts the
 * demo catalogue from src/lib/seed-data.ts, and creates a demo admin
 * + demo customer via better-auth's own signup endpoint.
 *
 * IMPORTANT — env loading order: src/lib/db.ts throws at import time
 * when MONGODB_URI is missing, and static imports run before this
 * module's body. So .env.local is parsed here at the top (synchronously,
 * before anything else), and src/lib/auth is imported DYNAMICALLY
 * inside runSeed, after the env is guaranteed to be loaded. Do not
 * turn the auth import into a static one.
 *
 * Idempotent: the seeded collections are cleared first, so re-running
 * the seed always produces the same state. Orders, newsletter
 * subscribers and banners are NOT touched — seeding must never wipe
 * real customer data.
 */
import { MongoClient, type Db } from "mongodb";
import { seedProducts, seedCategories, seedReviews, seedCoupons } from "../src/lib/seed-data";
import { ensureIndexes } from "../src/lib/indexes";
import { loadEnvLocal } from "./env-local";

/* .env.local is parsed here at the top (synchronously, before anything
 * else) — see the module docstring above. */
loadEnvLocal();

/** Drop keys whose value is `undefined` — the MongoDB driver rejects
 *  undefined field values on insert (e.g. compareAtPrice on products
 *  without a discount). */
function withoutUndefined<T extends Record<string, unknown>>(obj: T): T {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as T;
}

/** Rewrite a local `/foods/<file>` URL to its Cloudinary CDN URL
 *  when Cloudinary is configured (images were uploaded there by
 *  `npm run images:migrate`, public ID = file name without extension).
 *  MUST run inside runSeed, after loadEnvLocal() — seed-data.ts is
 *  evaluated at import time, before env loading, so the rewrite cannot
 *  live in the seed data itself. Unconfigured => local paths unchanged. */
function toCdnUrl(url: string): string {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  if (!cloudName || !url.startsWith("/foods/")) return url;
  const publicId = url.slice("/foods/".length).replace(/\.[^.]+$/, "");
  return `https://res.cloudinary.com/${cloudName}/image/upload/flavorix/foods/${publicId}`;
}

export interface SeedSummary {
  products: number;
  categories: number;
  reviews: number;
  coupons: number;
  adminEmail: string;
  customerEmail: string;
}

export async function runSeed(uri: string): Promise<SeedSummary> {
  const dbName = process.env.MONGODB_DB || "flavorix";
  const adminEmail = process.env.SEED_ADMIN_EMAIL || "admin@flavorix.com";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "Admin123";
  const customerEmail = "customer@flavorix.com";
  const customerPassword = "Customer123";

  const client = new MongoClient(uri);
  await client.connect();
  const db: Db = client.db(dbName);

  try {
    // --- Clear (idempotency) -------------------------------------------
    // better-auth is configured with `usePlural: true` (src/lib/auth.ts),
    // so its collections are the PLURAL names in COLLECTIONS
    // (src/lib/db.ts): "users", "sessions", "accounts", "verifications".
    await Promise.all([
      db.collection("products").deleteMany({}),
      db.collection("categories").deleteMany({}),
      db.collection("reviews").deleteMany({}),
      db.collection("coupons").deleteMany({}),
      db.collection("users").deleteMany({}),
      db.collection("sessions").deleteMany({}),
      db.collection("accounts").deleteMany({}),
      db.collection("verifications").deleteMany({}),
    ]);

    // --- Indexes ---------------------------------------------------------
    // Schema first, then data: unique indexes guard the inserts below,
    // and the order counter is seeded from any pre-existing orders.
    // (Orders are NOT cleared above, so re-seeding never wipes them.)
    const indexNames = await ensureIndexes(db);
    console.log(`Indexes ensured (${indexNames.length}).`);

    // --- Products --------------------------------------------------------
    // Image URLs are rewritten to the Cloudinary CDN here (after env
    // loading) — see toCdnUrl above.
    const now = new Date().toISOString();
    const productDocs = seedProducts.map((p) =>
      withoutUndefined({ ...p, images: p.images.map(toCdnUrl), createdAt: now, updatedAt: now }),
    );
    const insertedProducts = await db.collection("products").insertMany(productDocs);
    const idBySlug = new Map<string, string>();
    seedProducts.forEach((p, i) => {
      idBySlug.set(p.slug, insertedProducts.insertedIds[i].toHexString());
    });

    // --- Categories ------------------------------------------------------
    await db
      .collection("categories")
      .insertMany(seedCategories.map((c) => ({ ...c, image: toCdnUrl(c.image) })));

    // --- Reviews (seed data references products by slug) -----------------
    const reviewDocs = seedReviews.map((r) => {
      const productId = idBySlug.get(r.productSlug);
      if (!productId) throw new Error(`Seed review references unknown product slug: ${r.productSlug}`);
      return {
        customerName: r.customerName,
        rating: r.rating,
        text: r.text,
        verifiedPurchase: r.verifiedPurchase,
        productId,
        createdAt: now,
      };
    });
    await db.collection("reviews").insertMany(reviewDocs);

    // --- Coupons -----------------------------------------------------------
    await db.collection("coupons").insertMany(seedCoupons.map((c) => ({ ...c })));

    // --- Demo users (via better-auth's own signup, so passwords are
    // --- hashed exactly as the app hashes them) ---------------------------
    // Dynamic import: src/lib/auth -> src/lib/db throws when
    // MONGODB_URI is missing, so this must run after env loading above.
    // The auth client connects to the SAME database as `uri` because
    // both entry points set process.env.MONGODB_URI to it.
    const { auth } = await import("../src/lib/auth");

    await auth.api.signUpEmail({
      body: { name: "Flavorix Admin", email: adminEmail, password: adminPassword },
    });
    await db.collection("users").updateOne({ email: adminEmail }, { $set: { role: "admin" } });

    await auth.api.signUpEmail({
      body: { name: "Demo Customer", email: customerEmail, password: customerPassword },
    });
    // Customer keeps the default role ("customer").

    const summary: SeedSummary = {
      products: seedProducts.length,
      categories: seedCategories.length,
      reviews: seedReviews.length,
      coupons: seedCoupons.length,
      adminEmail,
      customerEmail,
    };

    console.log(`\nSeed complete (database "${dbName}"): ` +
      `${summary.products} products, ${summary.categories} categories, ` +
      `${summary.reviews} reviews, ${summary.coupons} coupons.`);
    console.log(`Admin:    ${adminEmail} (role: admin)`);
    console.log(`Customer: ${customerEmail} (role: customer)`);
    console.log("Passwords: admin from SEED_ADMIN_PASSWORD (default Admin123), " +
      "customer Customer123. Change them after first login.");
    return summary;
  } finally {
    await client.close();
  }
}

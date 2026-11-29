/**
 * MongoDB indexes — the query layer's performance contract.
 *
 * Run via `npm run db:indexes` (scripts/ensure-indexes.ts) and
 * automatically on every `npm run seed`. Idempotent: createIndex is
 * a no-op when an identical index already exists.
 *
 * Every index below backs a real query in src/lib/queries.ts or an
 * API route — no speculative indexes (each one costs write time).
 * The unique indexes also enforce integrity: duplicate slugs, emails
 * and order numbers become impossible, not just unlikely.
 *
 * NOTE — products have no `status` field (orders do), so there is no
 * product-status index. Search uses $regex (substring match), which
 * cannot use an index — a text index would only help if search
 * switched to $text, which changes matching behaviour; revisit if
 * the catalogue grows past a few thousand products.
 */
import type { Db, IndexSpecification } from "mongodb";
import { COLLECTIONS } from "./db";

interface IndexSpec {
  collection: string;
  keys: IndexSpecification;
  options?: { unique?: boolean; name: string };
}

const INDEXES: IndexSpec[] = [
  // Products — slug lookups (detail pages, /api/products/[slug]).
  { collection: COLLECTIONS.products, keys: { slug: 1 }, options: { unique: true, name: "slug_unique" } },
  // Products — listing filtered by category, newest first.
  { collection: COLLECTIONS.products, keys: { category: 1, createdAt: -1 }, options: { name: "category_createdAt" } },
  // Products — collections filtered by audience, newest first.
  { collection: COLLECTIONS.products, keys: { audience: 1, createdAt: -1 }, options: { name: "audience_createdAt" } },
  // Products — price range filters + price sorts.
  { collection: COLLECTIONS.products, keys: { price: 1 }, options: { name: "price" } },
  // Products — newest sort without a filter.
  { collection: COLLECTIONS.products, keys: { createdAt: -1 }, options: { name: "createdAt_desc" } },
  // Products — default "featured" sort (isFeatured desc, reviewCount desc).
  { collection: COLLECTIONS.products, keys: { isFeatured: -1, reviewCount: -1 }, options: { name: "featured_sort" } },
  // Orders — the human-readable number is unique (backstop for the
  // atomic counter in src/lib/counters.ts).
  { collection: COLLECTIONS.orders, keys: { orderNumber: 1 }, options: { unique: true, name: "orderNumber_unique" } },
  // Orders — "my orders" list, newest first.
  { collection: COLLECTIONS.orders, keys: { userId: 1, createdAt: -1 }, options: { name: "userId_createdAt" } },
  // Orders — admin list filtered by status, newest first.
  { collection: COLLECTIONS.orders, keys: { status: 1, createdAt: -1 }, options: { name: "status_createdAt" } },
  // Users — sign-in + admin lookups by email.
  { collection: COLLECTIONS.users, keys: { email: 1 }, options: { unique: true, name: "email_unique" } },
  // Categories — slug lookups.
  { collection: COLLECTIONS.categories, keys: { slug: 1 }, options: { unique: true, name: "slug_unique" } },
  // Coupons — checkout validates by code.
  { collection: COLLECTIONS.coupons, keys: { code: 1 }, options: { unique: true, name: "code_unique" } },
  // Reservations — availability check counts a date + time slot.
  { collection: COLLECTIONS.reservations, keys: { date: 1, time: 1 }, options: { name: "date_time" } },
  // Reservations — "my reservations" list, newest first.
  { collection: COLLECTIONS.reservations, keys: { userId: 1, createdAt: -1 }, options: { name: "userId_createdAt" } },
  // Reviews — food detail page lists a food's reviews, newest first.
  { collection: COLLECTIONS.reviews, keys: { productId: 1, createdAt: -1 }, options: { name: "productId_createdAt" } },
  // Reviews — one review per customer per food. Partial: legacy seed
  // reviews have no userId, and a unique index would treat every
  // missing userId as the same null value and fail. Only documents
  // WITH a userId take part in the uniqueness rule.
  {
    collection: COLLECTIONS.reviews,
    keys: { productId: 1, userId: 1 },
    options: {
      unique: true,
      name: "product_user_unique",
      partialFilterExpression: { userId: { $exists: true } },
    } as { unique?: boolean; name: string; partialFilterExpression?: Record<string, unknown> },
  },
];

/**
 * Create every index in INDEXES, then seed the atomic order counter
 * from the highest order number already in the database (so a store
 * that already has orders never reuses a number). Returns the list
 * of "collection.indexName" entries that now exist.
 *
 * Idempotency is by SPEC, not by name: an index with identical keys
 * and options under a different name (e.g. better-auth's own
 * `users_email_uidx`) already does the job, so it is kept as-is
 * instead of failing with IndexOptionsConflict. Only a same-name /
 * different-spec clash still throws — that means the schema genuinely
 * disagrees with the database, and failing loudly is correct.
 */
export async function ensureIndexes(db: Db): Promise<string[]> {
  const ensured: string[] = [];
  for (const spec of INDEXES) {
    const col = db.collection(spec.collection);
    const existing = await listIndexesSafe(col);
    const equivalent = existing.find(
      (idx) =>
        JSON.stringify(idx.key) === JSON.stringify(spec.keys) &&
        Boolean(idx.unique) === Boolean(spec.options?.unique),
    );
    if (equivalent) {
      ensured.push(`${spec.collection}.${equivalent.name} (exists)`);
      continue;
    }
    const name = await col.createIndex(spec.keys, spec.options);
    ensured.push(`${spec.collection}.${name}`);
  }
  await initOrderCounter(db);
  return ensured;
}

/** listIndexes() throws NamespaceNotFound on a collection that does
 *  not exist yet — treat that as "no indexes". */
async function listIndexesSafe(
  col: ReturnType<Db["collection"]>,
): Promise<Array<{ name: string; key: Record<string, unknown>; unique?: boolean }>> {
  try {
    const indexes = await col.listIndexes().toArray();
    return indexes as Array<{ name: string; key: Record<string, unknown>; unique?: boolean }>;
  } catch {
    return [];
  }
}

/**
 * Initialise the "order" counter (see src/lib/counters.ts) from the
 * highest sequence already used. Order numbers end in a 4-digit
 * sequence (VL-20261121-0042 -> 42); the order count is the fallback
 * when no numbers exist yet. No-op when the counter already exists.
 */
async function initOrderCounter(db: Db): Promise<void> {
  const counters = db.collection<{ _id: string; seq: number }>(COLLECTIONS.counters);
  const existing = await counters.findOne({ _id: "order" });
  if (existing) return;
  const orders = await db
    .collection(COLLECTIONS.orders)
    .find({}, { projection: { orderNumber: 1 } })
    .toArray();
  let maxSeq = orders.length;
  for (const o of orders) {
    const match = /(\d+)$/.exec(String((o as { orderNumber?: unknown }).orderNumber ?? ""));
    if (match) maxSeq = Math.max(maxSeq, Number.parseInt(match[1], 10));
  }
  await counters.insertOne({ _id: "order", seq: maxSeq });
}

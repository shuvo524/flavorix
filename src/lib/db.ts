/**
 * MongoDB access via the NATIVE driver (no Mongoose — removed from the
 * stack by the project owner). Single cached client for dev + prod.
 * Reads MONGODB_URI from the environment.
 *
 * LAZY by design: importing this module must NEVER throw, because
 * `next build` imports every route module to collect page data — and a
 * fresh clone has no .env.local yet. The client is created with a
 * localhost placeholder when MONGODB_URI is unset (the driver only
 * connects on first use), and getDb() throws a clear error at CALL
 * time when the URI is missing, so a misconfigured deploy fails
 * loudly on first request instead of silently.
 */
import { MongoClient, Db, ObjectId } from "mongodb";

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || "flavorix";

/** Placeholder used only so module import never throws; the driver
 *  connects lazily, so this is never contacted when getDb() guards
 *  the call (see below). */
const PLACEHOLDER_URI = "mongodb://127.0.0.1:27017/flavorix";

declare global {
  var __flavorixMongoClient: MongoClient | undefined;
}

let client: MongoClient;

if (process.env.NODE_ENV === "development") {
  if (!global.__flavorixMongoClient) {
    global.__flavorixMongoClient = new MongoClient(uri ?? PLACEHOLDER_URI, {
      // Atlas M0 (free tier) allows ~100 connections total per cluster.
      // Vercel spins up one function instance per burst; with the
      // driver's default pool (100/instance) a traffic spike exhausts
      // the cluster and every DB call 500s. 10/instance is plenty with
      // the 60s caches (review 2026-11-21, §3 bottleneck 1).
      maxPoolSize: 10,
      minPoolSize: 0,
    });
  }
  client = global.__flavorixMongoClient;
} else {
  client = new MongoClient(uri ?? PLACEHOLDER_URI, {
    maxPoolSize: 10,
    minPoolSize: 0,
  });
}

/**
 * Escape a user-supplied string for safe use in a MongoDB $regex query.
 * Without this, a single `(` in a search box throws an invalid-regex
 * error and 500s the endpoint (review 2026-11-21, S-1). Escaped input
 * is matched literally — no regex features are exposed to the client.
 */
export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function getDb(): Promise<Db> {
  if (!uri) {
    throw new Error(
      "MONGODB_URI is not set. Copy .env.example to .env.local and set it (MongoDB Atlas or a local mongod).",
    );
  }
  return client.db(dbName);
}

/** Synchronous Db handle (MongoClient connects lazily) — used by the
 *  Better Auth MongoDB adapter, which needs a Db at import time.
 *  Auth calls fail at runtime (connection refused) when MONGODB_URI
 *  is unset; they never fail the build. */
export function getRawDb(): Db {
  return client.db(dbName);
}

export async function getCollection<T extends object>(name: string) {
  const db = await getDb();
  return db.collection<T>(name);
}

/** Collection names, kept in one place. */
export const COLLECTIONS = {
  users: "users",
  sessions: "sessions",
  accounts: "accounts",
  verifications: "verifications",
  products: "products",
  categories: "categories",
  orders: "orders",
  coupons: "coupons",
  banners: "banners",
  subscribers: "subscribers",
  reviews: "reviews",
  reservations: "reservations",
  /** Atomic counters (order-number sequence) — see src/lib/counters.ts. */
  counters: "counters",
} as const;

export { ObjectId };

/** Serialize a Mongo document for JSON: ObjectId -> string `id`. */
export function toClient<T extends { _id?: ObjectId }>(doc: T): Omit<T, "_id"> & { id: string } {
  const { _id, ...rest } = doc as T & { _id?: ObjectId };
  return { ...rest, id: _id ? _id.toHexString() : "" };
}

/** Parse a string id back to ObjectId; returns null for invalid ids. */
export function toObjectId(id: string): ObjectId | null {
  return ObjectId.isValid(id) ? new ObjectId(id) : null;
}

/**
 * `npm run db:indexes` — create every MongoDB index in
 * src/lib/indexes.ts against MONGODB_URI (.env.local), and seed the
 * atomic order counter from existing orders. Idempotent — safe to
 * re-run any time. Run once after creating a new database (Atlas),
 * and after every deploy that adds an index. `npm run seed` calls
 * the same function, so a freshly seeded database already has its
 * indexes.
 */
import { MongoClient } from "mongodb";
import { loadEnvLocal } from "./env-local";
import { ensureIndexes } from "../src/lib/indexes";

loadEnvLocal();

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("MONGODB_URI is not set. Copy .env.example to .env.local and set it.");
    process.exit(1);
  }
  const dbName = process.env.MONGODB_DB || "flavorix";
  const client = new MongoClient(uri);
  await client.connect();
  try {
    const created = await ensureIndexes(client.db(dbName));
    console.log(`Indexes ensured on database "${dbName}":`);
    for (const name of created) console.log(`  ${name}`);
  } finally {
    await client.close();
  }
}

main().catch((err: unknown) => {
  console.error("ensure-indexes failed:", err);
  process.exit(1);
});

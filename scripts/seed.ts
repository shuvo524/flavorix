/**
 * `npm run seed` — seed the real MongoDB from MONGODB_URI (.env.local).
 * Idempotent: clears the seeded collections first (see seed-lib.ts).
 *
 * IMPORTANT — import order: .env.local MUST be parsed before
 * seed-lib is imported. seed-lib statically imports
 * src/lib/indexes -> src/lib/db, and db.ts captures
 * process.env.MONGODB_URI at import time into its client. A static
 * `import { runSeed } from "./seed-lib"` would evaluate db.ts before
 * the env file is read, leaving the auth client on the localhost
 * placeholder URI (127.0.0.1:27017) and failing demo-user creation
 * with ECONNREFUSED. So the env is loaded first and seed-lib is
 * imported dynamically, exactly like scripts/seed-memory.ts does.
 */
import { loadEnvLocal } from "./env-local";

loadEnvLocal();

async function main() {
  const { runSeed } = await import("./seed-lib");
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error(
      "MONGODB_URI is not set. Copy .env.example to .env.local and set it, " +
        "or use `npm run seed:memory` for an in-memory database.",
    );
    process.exit(1);
  }
  await runSeed(uri);
  // better-auth's Mongo client (imported via src/lib/auth) keeps the
  // event loop alive — exit explicitly once seeding is done.
  process.exit(0);
}

main().catch((err: unknown) => {
  console.error("Seed failed:", err);
  process.exit(1);
});

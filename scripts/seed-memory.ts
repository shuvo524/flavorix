/**
 * `npm run seed:memory` — one-shot seeding into a throwaway in-memory
 * MongoDB. Starts a memory server, seeds it via the shared seed logic,
 * prints the URI and a ready message, then exits.
 *
 * NOTE: the database lives only in this process — once the script exits,
 * the seeded data is gone. This is for verifying the seed logic (or for
 * scripts that read the printed URI and connect while it runs is NOT
 * possible after exit). For real local development use
 * `npx tsx scripts/dev-db.ts` (keeps running) + `npm run seed` instead.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { MongoMemoryServer } from "mongodb-memory-server";

async function main() {
  console.log("Starting in-memory MongoDB (first run downloads a mongod binary, one time)...");
  // Data dir on the main disk, NOT the OS temp dir: this VM's /tmp is a
  // small tmpfs (512M), and mongod on it fails index creation with
  // OutOfDiskSpace. The directory is removed again after the run.
  const dbPath = path.join(os.homedir(), ".cache", "flavorix-seed-mongo");
  fs.mkdirSync(dbPath, { recursive: true }); // mongodb-memory-server needs the dir to exist
  const mongod = await MongoMemoryServer.create({ instance: { dbPath } });
  const uri = mongod.getUri();

  // The seed logic (and better-auth, imported inside runSeed) reads the
  // database from the environment, so point it at the memory server
  // BEFORE importing seed-lib.
  process.env.MONGODB_URI = uri;
  process.env.MONGODB_DB = process.env.MONGODB_DB || "flavorix";
  if (!process.env.BETTER_AUTH_SECRET) {
    // Random per-run secret (dev-only script) — never a fixed default
    // (review 2026-11-21, S-10).
    const { randomBytes } = await import("node:crypto");
    process.env.BETTER_AUTH_SECRET = randomBytes(32).toString("hex");
  }

  const { runSeed } = await import("./seed-lib");
  await runSeed(uri);

  console.log(`\nSeeded in-memory MongoDB at: ${uri}`);
  console.log("Ready — but note this database disappears when this script exits.");
  console.log("For persistent local dev, use `npx tsx scripts/dev-db.ts` + `npm run seed`.");

  // Let better-auth's lazy background index creation finish before
  // stopping mongod, or the stop interrupts it (harmless but noisy).
  await new Promise((resolve) => setTimeout(resolve, 1000));
  await mongod.stop();
  fs.rmSync(dbPath, { recursive: true, force: true });
  process.exit(0);
}

main().catch((err: unknown) => {
  console.error("Seed (memory) failed:", err);
  process.exit(1);
});

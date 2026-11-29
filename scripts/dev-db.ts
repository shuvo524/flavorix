/**
 * Local dev database: starts an in-memory MongoDB and KEEPS RUNNING.
 * Usage:
 *   1. Run `npx tsx scripts/dev-db.ts` in one terminal.
 *   2. Copy the printed URI into .env.local as MONGODB_URI.
 *   3. Run `npm run seed` in another terminal, then `npm run dev`.
 * The database lives only while this process runs — stop it (Ctrl+C)
 * and the data is gone.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { MongoMemoryServer } from "mongodb-memory-server";

async function main() {
  console.log("Starting in-memory MongoDB (first run downloads a mongod binary, one time)...");
  // Data dir on the main disk, NOT the OS temp dir: this VM's /tmp is a
  // small tmpfs (512M), and mongod on it fails index creation with
  // OutOfDiskSpace. Data persists here between runs; `npm run seed`
  // clears and reseeds it.
  const dbPath = path.join(os.homedir(), ".cache", "flavorix-dev-mongo");
  fs.mkdirSync(dbPath, { recursive: true }); // mongodb-memory-server needs the dir to exist
  const mongod = await MongoMemoryServer.create({ instance: { dbPath } });
  const uri = mongod.getUri();
  console.log("\nMongoDB (in-memory) is running:");
  console.log(`  MONGODB_URI=${uri}`);
  console.log("\nPut that line in .env.local, then run `npm run seed` and `npm run dev`.");
  console.log("Press Ctrl+C to stop (all data in this database will be lost).");

  const shutdown = async () => {
    await mongod.stop();
    process.exit(0);
  };
  process.on("SIGINT", () => void shutdown());
  process.on("SIGTERM", () => void shutdown());

  // Keep the process alive until stopped.
  await new Promise(() => {});
}

main().catch((err: unknown) => {
  console.error("Failed to start in-memory MongoDB:", err);
  process.exit(1);
});

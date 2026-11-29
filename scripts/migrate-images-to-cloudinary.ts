/**
 * One-time migration: upload the seed product photos from
 * public/products/ to Cloudinary (folder `flavorix/foods`) so the
 * live store serves images from the CDN instead of the app server.
 *
 *   npm run images:migrate   # upload + print the URL map (no code changes)
 *
 * Requires CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY /
 * CLOUDINARY_API_SECRET in .env.local. Uploads use the file name
 * (without extension) as the Cloudinary public ID, so re-running is
 * idempotent — the same file overwrites the same asset.
 *
 * After uploading, re-run `npm run seed`: runSeed rewrites the seed
 * image URLs to Cloudinary automatically (see toCdnUrl in
 * scripts/seed-lib.ts). The rewrite lives in the seed — NOT in the
 * seed data — because seed-data.ts is evaluated at import time,
 * before .env.local is loaded. The local files stay in
 * public/products/ as a fallback (and for local dev without
 * Cloudinary); remove them only after the live site is verified.
 * See docs/cloudinary-migration.md for the full checklist.
 */
import fs from "node:fs";
import path from "node:path";
import { loadEnvLocal } from "./env-local";
import { isCloudinaryConfigured, uploadImage, CLOUDINARY_FOLDER } from "../src/lib/cloudinary";

loadEnvLocal();

const PRODUCTS_DIR = path.resolve(process.cwd(), "public", "products");

async function main() {
  if (!isCloudinaryConfigured()) {
    console.error(
      "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, " +
        "CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET in .env.local first.",
    );
    process.exit(1);
  }

  const files = fs
    .readdirSync(PRODUCTS_DIR)
    .filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f))
    .sort();
  if (files.length === 0) {
    console.error(`No image files found in ${PRODUCTS_DIR}.`);
    process.exit(1);
  }

  console.log(`Uploading ${files.length} files to Cloudinary folder "${CLOUDINARY_FOLDER}"...`);
  const mapping: Record<string, string> = {};
  const failed: string[] = [];
  for (const [i, file] of files.entries()) {
    const publicId = file.replace(/\.[^.]+$/, "");
    const buffer = fs.readFileSync(path.join(PRODUCTS_DIR, file));
    const url = await uploadImage(buffer, { publicId });
    if (url) {
      mapping[file] = url;
      console.log(`  [${i + 1}/${files.length}] ${file} -> ${url}`);
    } else {
      failed.push(file);
      console.error(`  [${i + 1}/${files.length}] ${file} FAILED`);
    }
  }

  if (failed.length > 0) {
    console.error(`\n${failed.length} upload(s) failed: ${failed.join(", ")}. Fix and re-run.`);
    process.exit(1);
  }
  console.log(`\nAll ${files.length} images uploaded.`);
  console.log(
    "Next: `npm run seed` — runSeed rewrites the seed image URLs to " +
      "Cloudinary automatically, then verify the storefront.",
  );
}

main().catch((err: unknown) => {
  console.error("Image migration failed:", err);
  process.exit(1);
});

/**
 * POST /api/upload — admin-only image upload (multipart form-data).
 *
 * - Accepts up to 5 images per request (field name "images", or a
 *   single "image"). Each file must be jpeg/png/webp/avif and ≤ 5 MB.
 * - When Cloudinary is configured, uploads go there (folder
 *   "flavorix/foods") and the response carries secure URLs.
 * - Otherwise files are saved under public/uploads/ with unique names
 *   and the response carries a `warning` (local files are ephemeral on
 *   Vercel — set up Cloudinary before going live).
 */
import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { isCloudinaryConfigured, uploadImage } from "@/lib/cloudinary";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rate-limit";
import { jsonError, requireAdminApi } from "../admin/_helpers";

export const runtime = "nodejs";

const MAX_FILES = 5;
const MAX_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/avif": ".avif",
};

const LOCAL_WARNING = "Cloudinary not configured — saved locally under /uploads/.";

export async function POST(req: Request) {
  // Rate-limit before the auth check: cheap, and it also throttles
  // unauthenticated floods against this endpoint. 10 uploads/min/IP
  // is plenty for manual admin uploads (5 images per request max).
  const rl = checkRateLimit(`upload:${getClientIp(req)}`, 10, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds);

  const denied = await requireAdminApi();
  if (denied) return denied;

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return jsonError("Invalid multipart form data.", 400);
  }

  const files = form.getAll("images").filter((f): f is File => f instanceof File);
  if (files.length === 0) {
    const single = form.get("image");
    if (single instanceof File) files.push(single);
  }
  if (files.length === 0) return jsonError("No image files were uploaded.", 400);
  if (files.length > MAX_FILES) {
    return jsonError(`Too many files — upload at most ${MAX_FILES} images at once.`, 400);
  }

  for (const file of files) {
    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      return jsonError(
        `"${file.name}" is not an accepted image type. Use JPEG, PNG, WebP or AVIF.`,
        400,
      );
    }
    if (file.size > MAX_SIZE_BYTES) {
      return jsonError(`"${file.name}" is larger than 5 MB.`, 400);
    }
    if (file.size === 0) {
      return jsonError(`"${file.name}" is empty.`, 400);
    }
  }

  const cloudinaryOn = isCloudinaryConfigured();
  const urls: string[] = [];
  let fellBackToLocal = false;

  for (const file of files) {
    const buffer = Buffer.from(await file.arrayBuffer());
    const ext = ALLOWED_TYPES[file.type] as string;

    if (cloudinaryOn) {
      const url = await uploadImage(buffer);
      if (url) {
        urls.push(url);
        continue;
      }
      // A single Cloudinary failure falls back to local storage rather
      // than failing the whole batch.
      fellBackToLocal = true;
    }

    const filename = `${Date.now()}-${randomBytes(6).toString("hex")}${ext}`;
    const dir = path.join(process.cwd(), "public", "uploads");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, filename), buffer);
    urls.push(`/uploads/${filename}`);
  }

  const warning =
    !cloudinaryOn || fellBackToLocal
      ? fellBackToLocal
        ? "Some images could not be uploaded to Cloudinary and were saved locally instead."
        : LOCAL_WARNING
      : undefined;

  return NextResponse.json({ urls, ...(warning ? { warning } : {}) });
}

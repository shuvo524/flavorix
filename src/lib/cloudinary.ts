/**
 * Cloudinary upload helper.
 *
 * Graceful degradation: when CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY /
 * CLOUDINARY_API_SECRET are not all set, `isCloudinaryConfigured()` is
 * false and `uploadImage()` returns null — callers (the /api/upload
 * route) fall back to saving files under public/uploads/.
 */
import { v2 as cloudinary } from "cloudinary";

/**
 * NOTE — lazy env reads: the values MUST be read at call time, not at
 * import time. The tsx scripts (images:migrate, seed) parse .env.local
 * with loadEnvLocal() after imports are evaluated, so module-level
 * `process.env.*` captures are still empty when this module loads and
 * `isCloudinaryConfigured()` would stay false forever. Next.js loads
 * .env.local itself before importing, so the app runtime is unaffected —
 * but the scripts need the lazy form.
 */
function getCloudinaryConfig(): {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
} | null {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) return null;
  return { cloudName, apiKey, apiSecret };
}

export function isCloudinaryConfigured(): boolean {
  return getCloudinaryConfig() !== null;
}

let cloudinaryConfigured = false;
function ensureConfigured(): boolean {
  const cfg = getCloudinaryConfig();
  if (!cfg) return false;
  if (!cloudinaryConfigured) {
    cloudinary.config({
      cloud_name: cfg.cloudName,
      api_key: cfg.apiKey,
      api_secret: cfg.apiSecret,
      secure: true,
    });
    cloudinaryConfigured = true;
  }
  return true;
}

export const CLOUDINARY_FOLDER = "flavorix/foods";

/**
 * Upload an image buffer to Cloudinary. Returns the secure URL, or null
 * when Cloudinary is not configured or the upload fails (callers fall
 * back to local storage). Never throws.
 */
export async function uploadImage(
  buffer: Buffer,
  options: { folder?: string; publicId?: string } = {},
): Promise<string | null> {
  if (!ensureConfigured()) return null;
  try {
    const result = await new Promise<{ secure_url?: string } | undefined>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: options.folder ?? CLOUDINARY_FOLDER,
          public_id: options.publicId,
          resource_type: "image",
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        },
      );
      stream.end(buffer);
    });
    return result?.secure_url ?? null;
  } catch {
    return null;
  }
}

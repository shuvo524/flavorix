/**
 * Cloudinary upload helper.
 *
 * Graceful degradation: when CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY /
 * CLOUDINARY_API_SECRET are not all set, `isCloudinaryConfigured()` is
 * false and `uploadImage()` returns null — callers (the /api/upload
 * route) fall back to saving files under public/uploads/.
 */
import { v2 as cloudinary } from "cloudinary";

const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
const apiKey = process.env.CLOUDINARY_API_KEY;
const apiSecret = process.env.CLOUDINARY_API_SECRET;

export function isCloudinaryConfigured(): boolean {
  return Boolean(cloudName && apiKey && apiSecret);
}

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: cloudName as string,
    api_key: apiKey as string,
    api_secret: apiSecret as string,
    secure: true,
  });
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
  if (!isCloudinaryConfigured()) return null;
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

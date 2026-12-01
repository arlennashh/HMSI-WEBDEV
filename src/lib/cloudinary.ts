export interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

function cleanEnvValue(raw: string | undefined): string {
  if (!raw) return "";
  let val = raw.trim();
  // Strip accidental surrounding quotes pasted into Vercel/Render Environment Variables
  if (
    (val.startsWith('"') && val.endsWith('"')) ||
    (val.startsWith("'") && val.endsWith("'"))
  ) {
    val = val.slice(1, -1).trim();
  }
  return val;
}

/**
 * Reads Cloudinary credentials from either:
 * 1) CLOUDINARY_CLOUD_NAME + CLOUDINARY_API_KEY + CLOUDINARY_API_SECRET
 * 2) CLOUDINARY_URL (cloudinary://API_KEY:API_SECRET@CLOUD_NAME)
 */
export function getCloudinaryConfig(): CloudinaryConfig | null {
  let cloudName = cleanEnvValue(process.env.CLOUDINARY_CLOUD_NAME);
  let apiKey = cleanEnvValue(process.env.CLOUDINARY_API_KEY);
  let apiSecret = cleanEnvValue(process.env.CLOUDINARY_API_SECRET);

  if (!cloudName || !apiKey || !apiSecret) {
    const rawUrl = cleanEnvValue(process.env.CLOUDINARY_URL);
    if (rawUrl) {
      const match = rawUrl.match(/^cloudinary:\/\/([^:]+):([^@]+)@(.+)$/i);
      if (match) {
        apiKey = apiKey || match[1].trim();
        apiSecret = apiSecret || match[2].trim();
        cloudName = cloudName || match[3].trim();
      }
    }
  }

  if (!cloudName || !apiKey || !apiSecret) return null;
  return { cloudName, apiKey, apiSecret };
}

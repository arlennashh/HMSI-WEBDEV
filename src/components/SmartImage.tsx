import React from "react";
import Image, { type ImageProps } from "next/image";

const OPTIMIZED_HOSTS = new Set([
  "res.cloudinary.com",
  "lh3.googleusercontent.com",
  "i.ytimg.com",
]);

function shouldBypassOptimizer(src: string): boolean {
  if (!src) return true;
  if (src.startsWith("data:") || src.startsWith("blob:")) return true;
  if (/\.svg(\?.*)?$/i.test(src)) return true;
  if (src.startsWith("/")) return false;
  try {
    const parsed = new URL(src);
    return !OPTIMIZED_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return true;
  }
}

export interface SmartImageProps extends Omit<ImageProps, "src"> {
  src: string;
  fallbackSrc?: string;
}

/**
 * Production-safe Next.js <Image> wrapper:
 * - Uses full Next.js Image Optimization (AVIF/WebP + responsive sizes) for
 *   local `/images/*`, `/uploads/*`, and Cloudinary CDN assets.
 * - Gracefully sets `unoptimized` for `data:`, `blob:`, `.svg`, or arbitrary
 *   external URLs so user-supplied media never crashes Next.js Image Loader.
 */
export function SmartImage({
  src,
  fallbackSrc = "/images/hero-hmsi.jpg",
  alt,
  unoptimized,
  ...rest
}: SmartImageProps) {
  const safeSrc = src?.trim() || fallbackSrc;
  const bypass = unoptimized ?? shouldBypassOptimizer(safeSrc);

  return <Image src={safeSrc} alt={alt} unoptimized={bypass} {...rest} />;
}

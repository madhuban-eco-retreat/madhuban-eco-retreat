import Image from "next/image";
import { webPhoto } from "@/lib/web-photos";

/**
 * next/image with the site's photo defaults, so every page loads images the
 * same light, calm way:
 *
 * - quality defaults to 80 and is capped at 90. At 75 AVIF visibly softened
 *   fine detail (foliage, text on the aerial map), so large photos read as
 *   blurry. Heroes and full-width photos should pass quality={90}.
 * - a brand-beige placeholder fills the image box until the photo arrives, so
 *   there are no white holes or late "pops" while scrolling. It is a data URL
 *   that next/image renders on the server, so it works before hydration.
 * - AVIF photos from the bucket are swapped for a WebP copy the optimiser can
 *   resize (see lib/web-photos.js).
 * - images are lazy unless the caller marks one `priority` (the hero only).
 *
 * Works in server and client components (no "use client" needed). Use plain
 * next/image for logos and transparent graphics, where a placeholder colour
 * behind the artwork would show.
 */
export const BRAND_PLACEHOLDER =
  // An 8x5 SVG filled with #E9DFD0 (a lighter tint of the brand beige #E0D1BC).
  // Kept pre-encoded so the module has no Node-only APIs and works in client components.
  "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4IiBoZWlnaHQ9IjUiPjxyZWN0IHdpZHRoPSI4IiBoZWlnaHQ9IjUiIGZpbGw9IiNFOURGRDAiLz48L3N2Zz4=";

const DEFAULT_QUALITY = 80;
const MAX_QUALITY = 90;

export default function SmoothImage({ src, quality, placeholder, alt = "", ...props }) {
  const q = Math.min(Number(quality) || DEFAULT_QUALITY, MAX_QUALITY);
  return <Image {...props} src={webPhoto(src)} alt={alt} quality={q} placeholder={placeholder ?? BRAND_PLACEHOLDER} />;
}

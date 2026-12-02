import Image from "next/image";

/**
 * next/image with the site's photo defaults, so every page loads images the
 * same light, calm way:
 *
 * - quality is capped at 75. The originals are large camera files; above 75
 *   the AVIF/WebP output grows fast with no visible gain on screens.
 * - a brand-beige placeholder fills the image box until the photo arrives, so
 *   there are no white holes or late "pops" while scrolling. It is a data URL
 *   that next/image renders on the server, so it works before hydration.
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

const MAX_QUALITY = 75;

export default function SmoothImage({ quality, placeholder, alt = "", ...props }) {
  const q = Math.min(Number(quality) || MAX_QUALITY, MAX_QUALITY);
  return <Image {...props} alt={alt} quality={q} placeholder={placeholder ?? BRAND_PLACEHOLDER} />;
}

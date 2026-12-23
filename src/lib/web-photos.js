/**
 * Web-sized copies of the bucket's AVIF photos.
 *
 * The image optimiser does not resize AVIF sources: it returns the original
 * file at every width, so a phone was sent a 400 KB photo for a 384px slot.
 * WebP copies (2000px wide at most) live in public/images/r2 under the same
 * path, and these the optimiser does resize. SmoothImage swaps them in, so
 * components keep using the bucket URL.
 *
 * To add one: save the WebP in public/images/r2 and list its path here.
 */
const BUCKET = "https://pub-ec3822a2d8d6482db36eb9dadc028ea6.r2.dev/";

// Bucket names with spaces or symbols, mapped to a clean file name.
const RENAMED = {
  "experiences/forest-walk/Nature & Forest From Madhuban Eco Retreat - 1": "experiences/forest-walk/nature-forest-1",
  "experiences/forest-walk/Ratapani Forest Walk With Madhuban Eco Retreat Team": "experiences/forest-walk/ratapani-forest-walk-team",
};

const WEB_PHOTOS = new Set([
  "about/Safari_Tent_-_Madhuban_Eco_Retreat_Bhopal_pbpcgr",
  "about/vision-mission/camping-tent-new-madhuban-eco-retreat-bhopal",
  "about/vision-mission/tourists-jungle-safari-jeep-madhuban-eco-retreat-ratapani",
  "day-outing/madhuban-eco-retreat-forest-view-hero-section-1",
  "day-outing/package/adventure-activities-in-madhuban-eco-retreat-bhopal",
  "day-outing/package/pool-side-image-madhuban-eco-retreat-bhopal",
  "dining/dinning-area-image-5-madhuban-eco-retreat",
  "dining/dinning-area-image-6-madhuban-eco-retreat-bhopal",
  "dining/dinning-area-image-7-madhuban-eco-retreat-bhopal",
  "dining/dinning-area-image-8-madhuban-eco-retreat-bhopal",
  "dining/food-image-2-madhuban-eco-retreat-bhopal",
  "dining/food-image-3-madhuban-eco-retreat-bhopal",
  "dining/food-image-6-madhuban-eco-retreat-bhopal",
  "dining/food-image-7-madhuban-eco-retreat",
  "dining/food-image-8-madhuban-eco-retreat-bhopal",
  "dining/food-image-9-madhuban-eco-retreat-bhopal",
  "dining/food-image-madhuban-eco-retreat",
  "dining/food-image-madhuban-eco-retreat-bhopal",
  "dining/food-image-madhuban-eco-retreat-bhopal-1",
  "dining/food-image-madhuban-eco-retreat-ratapani-bhopal",
  "dining/food-image-madhuban-eco-retreat2",
  "experiences/banner/cultural-tribal-dance-madhuban-eco-retreat",
  "experiences/forest-walk/nature-forest-1",
  "experiences/forest-walk/ratapani-forest-walk-team",
  "experiences/forest-walk/nature-visit-ratapani-madhuban-eco-retreat-bhopal-2",
  "home/banner/desktop/madhuban-eco-retreat-forest-view-hero-section-1",
  "home/welcome/video-preview",
  "stay/camping-tent/camping-tent-new-madhuban-eco-retreat-bhopal",
  "stay/glamping-tent/glamping-tent-gallery-image-madhuban-eco-retreat",
  "stay/glamping-tent/glamping-tent-interior-image-madhuban-eco-retreat-bhopal",
  "stay/glamping-tent/glamping-tent-madhuban-eco-retreat-bhopal",
  "stay/glamping-tent/glamping-tent-madhuban-eco-retreat-bhopal-image",
  "stay/glamping-tent/glamping-tent-madhuban-eco-retreat-bhopal-image-2-1",
  "stay/glamping-tent/glamping-tents-image-madhuban-eco-retreat-bhopal",
  "stay/mud-house/mud-house-gallery-image-2-madhuban-eco-retreat",
  "stay/mud-house/mud-house-image-3-madhuban-eco-retreat-bhopal",
  "stay/mud-house/mud-house-image-madhuban-eco-retreat-bhopal",
  "stay/pool/pool-side-image-madhuban-eco-retreat-bhopal-1",
  "stay/pool/pool-side-vila-madhuban-eco-retreat-bhopal",
  "stay/pool/pool-view-image-madhuban-eco-retreat-bhopal",
  "stay/safari-tent/Safari_Tent_-_Madhuban_Eco_Retreat_Bhopal_pbpcgr",
  "stay/safari-tent/safari-tent-customer-stay-madhuban-eco-retreat-1",
  "stay/safari-tent/stay-at-safari-tent-madhuban-eco-retreat",
]);

export function webPhoto(src) {
  if (typeof src !== "string" || !src.startsWith(BUCKET) || !src.endsWith(".avif")) return src;
  const name = src.slice(BUCKET.length, -".avif".length);
  const path = RENAMED[name] ?? name;
  return WEB_PHOTOS.has(path) ? `/images/r2/${path}.webp` : src;
}

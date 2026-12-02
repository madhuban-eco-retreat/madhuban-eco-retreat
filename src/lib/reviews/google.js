import "server-only";

/**
 * Live Google rating for the property, from the Places API (New).
 *
 * Needs GOOGLE_PLACES_API_KEY (server-only, never NEXT_PUBLIC_) in the Vercel
 * project, with the "Places API (New)" enabled and the key restricted to it.
 * The result is cached for a day, so the site makes about one call a day
 * however many visitors it gets. Without a key, or if Google errors, this
 * returns null and the page falls back to the static figure.
 */
export const GOOGLE_PLACE_ID = "ChIJ8aTzfCu1fTkRYfqcfX7vLLg";
export const GOOGLE_MAPS_URL = `https://www.google.com/maps/place/?q=place_id:${GOOGLE_PLACE_ID}`;

export async function getGoogleRating() {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) return null;
  try {
    const res = await fetch(`https://places.googleapis.com/v1/places/${GOOGLE_PLACE_ID}`, {
      headers: {
        "X-Goog-Api-Key": key,
        "X-Goog-FieldMask": "rating,userRatingCount,googleMapsUri",
      },
      next: { revalidate: 86400, tags: ["google-rating"] },
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (typeof data.rating !== "number" || !data.userRatingCount) return null;
    return {
      rating: Math.round(data.rating * 10) / 10,
      count: data.userRatingCount,
      url: data.googleMapsUri || GOOGLE_MAPS_URL,
    };
  } catch {
    return null;
  }
}

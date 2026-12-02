import TripAdvisorBadge from "./TripAdvisorBadge";
import { getGoogleRating, GOOGLE_MAPS_URL } from "@/lib/reviews/google";

// Shown until GOOGLE_PLACES_API_KEY is set in Vercel, or if Google can't be reached.
const FALLBACK = { rating: 4.5, count: null, url: GOOGLE_MAPS_URL };

const STAR = "M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z";

/** Five stars filled to the rating: 4.6 fills the fifth star 60%. */
function Stars({ value }) {
  return (
    <div className="flex items-center gap-1" role="img" aria-label={`Rated ${value.toFixed(1)} out of 5`}>
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.max(0, Math.min(1, value - i)) * 100;
        return (
          <span key={i} className="relative inline-block w-5 h-5" aria-hidden="true">
            <svg className="absolute inset-0 w-5 h-5 text-[#E3D9C6]" fill="currentColor" viewBox="0 0 20 20"><path d={STAR} /></svg>
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill}%` }}>
              <svg className="w-5 h-5 text-[#FBBC04]" fill="currentColor" viewBox="0 0 20 20"><path d={STAR} /></svg>
            </span>
          </span>
        );
      })}
    </div>
  );
}

export default async function RatingsBar() {
  const { rating, count, url } = (await getGoogleRating()) || FALLBACK;

  return (
    <section className="bg-[#FAF7F2] border-t border-[#C8B99A] py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Heading */}
        <h2 className="text-center text-sm font-medium text-charcoal/60 uppercase tracking-widest mb-6">
          Reviews & Recognition
        </h2>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-8 sm:gap-16">
          <TripAdvisorBadge />

          {/* Divider */}
          <div className="hidden sm:block w-px h-16 bg-[#C8B99A]" />

          {/* Google Reviews Widget */}
          <div className="flex flex-col items-center gap-2">
            <p className="text-xs text-charcoal/50 uppercase tracking-wider">
              Google Reviews
            </p>

            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col items-center gap-1 group"
            >
              <Stars value={rating} />
              <span className="text-sm font-semibold text-charcoal">
                {rating.toFixed(1)} / 5
                {count ? (
                  <span className="font-normal text-charcoal/60"> · {count.toLocaleString("en-IN")} reviews</span>
                ) : null}
              </span>
              <span className="text-xs text-charcoal/50">
                View on Google Maps
              </span>
              <div className="flex items-center gap-1 mt-1">
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span className="text-xs text-charcoal/50">Google</span>
              </div>
            </a>
          </div>

          {/* Divider */}
          <div className="hidden sm:block w-px h-16 bg-[#C8B99A]" />

          {/* TTF Excellence Award 2026 — from the organizer, not a guest review,
              which is why it's kept visually distinct from the two review
              widgets and the section heading no longer implies guests gave it. */}
          <div className="flex flex-col items-center gap-2">
            <p className="text-xs text-charcoal/50 uppercase tracking-wider mb-1">
              Award Winner
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://pub-ec3822a2d8d6482db36eb9dadc028ea6.r2.dev/home/Madhuban_Award_Certificate_800x627.jpg"
              alt="TTF Excellence Award 2026 — Best Value Leisure Product, presented to Madhuban Eco Retreat"
              width={160}
              height={125}
              className="rounded-md shadow-sm object-cover"
            />
            <span className="text-xs text-charcoal/50">
              TTF Best Value Leisure Product
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

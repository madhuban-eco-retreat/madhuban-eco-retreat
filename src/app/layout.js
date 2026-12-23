import "../styles/globals.css";
import "../styles/variables.css";
import Analytics from "@/components/analytics/Analytics";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Playfair_Display, Lato, Archivo_Narrow } from "next/font/google";

// Self-hosted via next/font (downloaded at build time, served from this
// domain) instead of the previous `@import url(fonts.googleapis.com/...)` in
// globals.css. That import was render-blocking: the browser had to fetch and
// parse globals.css, discover the @import, then make two more sequential
// round-trips (fonts.googleapis.com for the stylesheet, fonts.gstatic.com for
// the actual font files) before any text could render in the right font.
// next/font eliminates both of those external round-trips entirely, and
// applies font-display: swap plus matched fallback-font metrics automatically
// (the latter is what actually reduces layout shift when the real font
// swaps in — this file only wires up the CSS variables; --font-primary
// below still lists "Sitka Banner" first, so the fallback order guests
// actually see is unchanged).
const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-playfair-display",
  display: "swap",
});

// The brand book (MADHUBAN STATIONERY DESIGN, 2024) sets Arial Narrow as the
// secondary face. Arial Narrow is a licensed Monotype font that most phones do
// not have, so the `font-arial-narrow` utility used for taglines and labels
// fell back to Lato. Archivo Narrow is the closest open-licence match; it is
// self-hosted by next/font like the other two faces.
const archivoNarrow = Archivo_Narrow({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-archivo-narrow",
  display: "swap",
});

const lato = Lato({
  subsets: ["latin"],
  weight: ["300", "400", "700"],
  variable: "--font-lato",
  display: "swap",
});

export const metadata = {
  title: "Madhuban Eco Retreat | Nature Resort Near Ratapani Tiger Reserve",
  description:
    "Madhuban Eco Retreat — eco-luxury jungle resort near Ratapani Tiger Reserve, Bhopal. Safari tents, mud houses, glamping & poolside villas. Book direct.",
  metadataBase: new URL("https://www.madhubanecoretreat.com"),
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/images/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/images/icons/apple-touch-icon.png",
  },
};

// Chrome-free on purpose: this layout owns only <html>/<body>, fonts, global CSS
// and site-wide analytics. The marketing header/footer/modals live in
// (marketing)/layout.js so /book and /admin do not inherit them. Analytics stays
// here deliberately — the booking funnel is exactly where conversion tracking
// has to keep firing.
export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${playfairDisplay.variable} ${lato.variable} ${archivoNarrow.variable}`}>
      <body className="antialiased">
        <Analytics />
        {/* Real-user Core Web Vitals; switch on under Speed Insights in the Vercel project. */}
        <SpeedInsights />

        {children}
      </body>
    </html>
  );
}

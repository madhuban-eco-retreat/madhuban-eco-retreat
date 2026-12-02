import "../styles/globals.css";
import "../styles/variables.css";
import Script from "next/script";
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
    icon: "https://pub-ec3822a2d8d6482db36eb9dadc028ea6.r2.dev/logo/madhuban-eco-retreat-bhopal-logo.png",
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
      <head>
        <Script
          strategy="afterInteractive"
          src="https://t.contentsquare.net/uxa/d252099aa0f2e.js"
        ></Script>
        <Script
          strategy="afterInteractive"
          async
          src="https://www.googletagmanager.com/gtag/js?id=G-DBTW8G5KT3"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', 'G-DBTW8G5KT3')`}
        </Script>

        <Script id="googletagmanager" strategy="afterInteractive">
          {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
          new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
          j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
          'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
          })(window,document,'script','dataLayer','GTM-MKKPGJ72');`}
        </Script>
      </head>

      <body className="antialiased">
        <noscript
          dangerouslySetInnerHTML={{
            __html: `
      <iframe
        src="https://www.googletagmanager.com/ns.html?id=GTM-MKKPGJ72"
        height="0"
        width="0"
        style="display:none;visibility:hidden"
      ></iframe>
    `,
          }}
        />

        {children}
      </body>
    </html>
  );
}

"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { track } from "@/lib/analytics";

const GA_ID = "G-DBTW8G5KT3";
const GTM_ID = "GTM-MKKPGJ72";
const CONTENTSQUARE_SRC = "https://t.contentsquare.net/uxa/d252099aa0f2e.js";

/** Where on the page a contact link sits, for the `link_location` parameter. */
function linkLocation(el) {
  const explicit = el.closest("[data-link-location]");
  if (explicit) return explicit.getAttribute("data-link-location");
  if (el.closest("header, nav")) return "header";
  if (el.closest("footer")) return "footer";
  if (el.closest(".fixed")) return "floating";
  return "cta";
}

/**
 * Site analytics. Skipped entirely on /admin so staff browsing the back office
 * never shows up as traffic. Also reports every tel: and WhatsApp click from a
 * single delegated listener, so no link needs its own handler.
 */
export default function Analytics() {
  const pathname = usePathname() || "";
  const isAdmin = pathname.startsWith("/admin");

  useEffect(() => {
    if (isAdmin) return undefined;
    const onClick = (event) => {
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!link) return;
      const href = link.getAttribute("href") || "";
      const base = { page_path: window.location.pathname, link_location: linkLocation(link) };
      if (href.startsWith("tel:")) track("click_call", base);
      else if (href.includes("wa.me/") || href.includes("api.whatsapp.com")) track("click_whatsapp", base);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [isAdmin]);

  if (isAdmin) return null;

  return (
    <>
      <noscript>
        <iframe
          src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
          height="0"
          width="0"
          style={{ display: "none", visibility: "hidden" }}
          title="Google Tag Manager"
        />
      </noscript>
      <Script id="contentsquare" strategy="lazyOnload" src={CONTENTSQUARE_SRC} />
      <Script strategy="afterInteractive" src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} />
      <Script id="google-analytics" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GA_ID}');`}
      </Script>
      <Script id="googletagmanager" strategy="afterInteractive">
        {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${GTM_ID}');`}
      </Script>
    </>
  );
}

"use client";
import { useEffect } from "react";

// The listing is filed under "Dongri, Sehore District", which matches the
// official Google Business Profile address (Village Bori, Rehti, Dongri, Budhni).
const TRIPADVISOR_URL =
  "https://www.tripadvisor.co.uk/Hotel_Review-g19862956-d19859032-Reviews-Madhuban_Eco_Retreat-Dongri_Sehore_District_Madhya_Pradesh.html";
const TRIPADVISOR_WIDGET_SRC =
  "https://www.jscache.com/wejs?wtype=cdsratingsonlynarrow&uniq=351&locationId=19859032&lang=en_UK&border=true&display_version=2";

export default function TripAdvisorBadge() {
  // Injected from an effect rather than rendered as markup: the widget script
  // resolves its container the moment it executes, so it has to run after
  // #TA_cdsratingsonlynarrow351 is in the DOM. Guarded against double-injection,
  // and removed on unmount so a later mount re-runs it against the fresh
  // container instead of finding a stale tag and skipping.
  useEffect(() => {
    if (document.querySelector(`script[src="${TRIPADVISOR_WIDGET_SRC}"]`)) {
      return;
    }

    const script = document.createElement("script");
    script.src = TRIPADVISOR_WIDGET_SRC;
    script.async = true;
    script.setAttribute("data-loadtrk", "");
    document.body.appendChild(script);

    return () => {
      const existing = document.querySelector(
        `script[src="${TRIPADVISOR_WIDGET_SRC}"]`,
      );
      if (existing) existing.remove();
    };
  }, []);

  // The widget script rewrites #TA_cdsratingsonlynarrow351 in place once it
  // runs, swapping this lockup for the live rating and review count. The
  // lockup below is only what shows until then.
  return (
    <div className="flex flex-col items-center gap-2">
      <p className="text-xs text-charcoal/50 uppercase tracking-wider mb-1">
        TripAdvisor
      </p>
      <div
        id="TA_cdsratingsonlynarrow351"
        className="TA_cdsratingsonlynarrow"
      >
        <ul id="KKpRG73CbUYj" className="TA_links 4xo0Wl">
          <li id="xd36h8rA4" className="NnLYwGogV4b">
            <a
              target="_blank"
              rel="noopener noreferrer"
              href={TRIPADVISOR_URL}
              className="inline-flex items-center justify-center min-h-11"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://www.tripadvisor.co.uk/img/cdsi/img2/branding/v2/Tripadvisor_lockup_horizontal_secondary_registered-18034-2.svg"
                alt="TripAdvisor"
                width={160}
                height={40}
              />
            </a>
          </li>
        </ul>
      </div>
    </div>

  );
}

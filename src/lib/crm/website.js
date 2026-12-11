import "server-only";
import { captureLead } from "./leads";
import { getCrmSettings } from "./context";
import { guessInterest } from "./core.mjs";

/**
 * Website enquiry form → CRM lead. Visitors who came from a Google ad (gclid,
 * wbraid, gbraid or utm_source=google with cpc) are tagged Google Ads.
 * Best-effort: errors are logged, never thrown.
 */
export async function captureWebsiteLead(f) {
  try {
    const settings = await getCrmSettings();
    if (settings._missing || !settings.website_leads_enabled) return;
    const utm = Object.fromEntries(Object.entries(f.utm ?? {}).filter(([, v]) => v));
    const fromGoogleAds = Boolean(utm.gclid || utm.wbraid || utm.gbraid || (utm.source === "google" && /cpc|paid|ppc/.test(utm.medium ?? "")));
    const fromMeta = /facebook|instagram|meta|fb|ig/.test((utm.source ?? "").toLowerCase());
    const answers = [
      ["Package", f.package], ["Stay type", f.stayType], ["Check-in", f.checkin],
      ["Guests", f.guests], ["Estimate shown", f.estimate], ["Page", f.landingPage],
    ].filter(([, a]) => a).map(([q, a]) => ({ q, a }));
    await captureLead({
      lead: {
        name: f.name,
        phone: f.phone,
        interest: guessInterest(f.package, f.stayType, f.landingPage),
        source: fromGoogleAds ? "google_ads" : fromMeta ? "meta" : "website",
        source_detail: utm.campaign || f.landingPage || null,
        utm,
        form_answers: answers,
      },
      activity: { kind: "form", body: `Enquiry form on the website${f.landingPage ? ` (${f.landingPage})` : ""}.` },
    });
  } catch (err) {
    console.error("[crm] website lead copy failed:", err);
  }
}

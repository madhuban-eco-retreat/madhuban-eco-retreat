/**
 * One place for GA4 events. Names and parameters follow the tracking plan in
 * the website brief. Never pass personal data (name, phone, email) here.
 */
export function track(eventName, params = {}) {
  if (typeof window === "undefined") return;
  try {
    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag === "function") {
      window.gtag("event", eventName, params);
    } else {
      window.dataLayer.push({ event: eventName, ...params });
    }
  } catch {
    // Analytics must never break the page.
  }
}

/**
 * Fire an event at most once per key per browser session — used for
 * `purchase`, which must not repeat when the confirmation page is refreshed.
 */
export function trackOnce(key, eventName, params) {
  if (typeof window === "undefined") return;
  try {
    const storeKey = `ga_sent_${eventName}_${key}`;
    if (window.sessionStorage.getItem(storeKey)) return;
    window.sessionStorage.setItem(storeKey, "1");
  } catch {
    // sessionStorage can throw in private mode; fall through and send.
  }
  track(eventName, params);
}

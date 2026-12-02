import { BUSINESS } from "@/lib/content/business";
import { lowestRegularRate, rateCardRows, formatInr } from "@/lib/pricing/rate-card.mjs";

/**
 * The one schema.org entity for the resort. The marketing layout prints it on
 * every page, and page schemas point at it through ORG_ID instead of carrying
 * their own copy of the name, address and phone. Google then sees a single
 * business with one consistent NAP, matching the Google Business Profile.
 *
 * NAP comes from BUSINESS (src/lib/content/business.js); prices from the rate card.
 */
export const SITE_URL = BUSINESS.url;
export const ORG_ID = `${SITE_URL}/#organization`;
export const ORG_REF = { "@id": ORG_ID };

const R2 = "https://pub-ec3822a2d8d6482db36eb9dadc028ea6.r2.dev";
const MAP_URL = "https://maps.app.goo.gl/YBcoQ4owh71Ly4so6";

export const POSTAL_ADDRESS = {
  "@type": "PostalAddress",
  streetAddress: BUSINESS.address.streetAddress,
  addressLocality: BUSINESS.address.locality,
  addressRegion: BUSINESS.address.region,
  postalCode: BUSINESS.address.postalCode,
  addressCountry: BUSINESS.address.country,
};

/** Name, address, phone and identity: the fields every copy must agree on. */
const IDENTITY = {
  "@type": "Resort",
  "@id": ORG_ID,
  name: BUSINESS.name,
  url: `${SITE_URL}/`,
  telephone: BUSINESS.phone,
  email: BUSINESS.email,
  address: POSTAL_ADDRESS,
  geo: { "@type": "GeoCoordinates", latitude: BUSINESS.geo.latitude, longitude: BUSINESS.geo.longitude },
};

export function organizationSchema() {
  const highestAp = Math.max(...rateCardRows().map((r) => r.regular.AP));
  return {
    "@context": "https://schema.org",
    ...IDENTITY,
    alternateName: ["Madhuban Eco Retreat Ratapani", "Madhuban Eco Retreat Bhopal"],
    description:
      "Eco resort on the edge of Ratapani Tiger Reserve near Bhopal, Madhya Pradesh, with safari tents, mud houses, glamping tents and a pool side villa, plus jungle safaris, nature walks, birding and day outings.",
    logo: `${R2}/logo/madhuban-eco-retreat-bhopal-logo.png`,
    image: `${R2}/home/banner/desktop/madhuban-eco-retreat-forest-view-hero-section-1.avif`,
    hasMap: MAP_URL,
    priceRange: `${formatInr(lowestRegularRate())} - ${formatInr(highestAp)} per night (2 guests, meals included)`,
    currenciesAccepted: "INR",
    checkinTime: "14:00",
    checkoutTime: "11:00",
    parentOrganization: { "@type": "Organization", name: BUSINESS.parent },
    areaServed: ["Bhopal", "Sehore", "Raisen", "Indore", "Madhya Pradesh"],
    contactPoint: {
      "@type": "ContactPoint",
      telephone: BUSINESS.phone,
      contactType: "reservations",
      availableLanguage: ["English", "Hindi"],
      areaServed: "IN",
    },
    sameAs: BUSINESS.sameAs,
  };
}

/**
 * Turns a page's own Resort/LodgingBusiness block into a view of the shared
 * entity: page-specific details (offers, amenities, FAQs nearby) stay, while
 * the identity fields are replaced by the canonical ones so no page can drift.
 */
export function withOrg(node) {
  const { logo, sameAs, ...rest } = node;
  return { ...rest, ...IDENTITY };
}

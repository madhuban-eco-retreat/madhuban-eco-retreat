import { BUSINESS } from "@/lib/content/business";

/**
 * Contact links derived from the one phone number in BUSINESS (business.js).
 * Import these instead of typing the number into a component, so a number
 * change is a one-line edit.
 */
export const PHONE_E164 = BUSINESS.phone; // "+919770558419"
export const PHONE_DIGITS = PHONE_E164.replace(/\D/g, ""); // "919770558419"
export const TEL_HREF = `tel:${PHONE_E164}`;
export const WA_URL = `https://wa.me/${PHONE_DIGITS}`;

/** WhatsApp link with a prefilled message. */
export const waLink = (text) => `${WA_URL}?text=${encodeURIComponent(text)}`;

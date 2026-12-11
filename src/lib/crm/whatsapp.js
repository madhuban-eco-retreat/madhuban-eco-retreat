import "server-only";
import crypto from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Meta WhatsApp Cloud API, called directly (no AiSensy-style middleman).
 *
 * Environment:
 *   WHATSAPP_ACCESS_TOKEN     System User token with whatsapp_business_messaging
 *   WHATSAPP_PHONE_NUMBER_ID  The business number's id in WhatsApp Manager
 *   META_APP_SECRET           Used to check that webhooks really come from Meta
 *   META_VERIFY_TOKEN         Any long random string, also typed into the Meta app
 *   META_GRAPH_VERSION        Optional, defaults below
 */
export const GRAPH_VERSION = process.env.META_GRAPH_VERSION || "v24.0";

export function whatsappConfigured() {
  return Boolean(process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
}

/** True when the X-Hub-Signature-256 header matches the raw request body. */
export function verifyMetaSignature(rawBody, header) {
  const secret = process.env.META_APP_SECRET;
  if (!secret || !header?.startsWith("sha256=")) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  const given = header.slice("sha256=".length);
  if (given.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(given, "hex"), Buffer.from(expected, "hex"));
}

/** GET handshake Meta does once when you save the webhook URL. */
export function verifyWebhookChallenge(searchParams) {
  const token = process.env.META_VERIFY_TOKEN;
  if (token && searchParams.get("hub.mode") === "subscribe" && searchParams.get("hub.verify_token") === token) {
    return searchParams.get("hub.challenge");
  }
  return null;
}

async function callApi(payload) {
  const res = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", ...payload }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = json?.error?.error_data?.details || json?.error?.message || `WhatsApp API error ${res.status}`;
    const err = new Error(msg);
    // @ts-ignore
    err.code = json?.error?.code;
    throw err;
  }
  return json?.messages?.[0]?.id ?? null;
}

/**
 * Send a message and record it. Free text only works within 24 hours of the
 * guest's last message; outside that window Meta requires a template.
 *
 * @param {object} p
 * @param {string} p.phone        digits with country code
 * @param {string | null} [p.leadId]
 * @param {string} [p.text]       free text
 * @param {{ name: string, language?: string, bodyParams?: string[], buttonUrlParam?: string }} [p.template]
 * @param {string} [p.origin]     inbox | auto_not_answering | journey | campaign
 * @param {string | null} [p.sentBy]
 * @param {string} [p.previewText] what to show on the timeline for a template
 */
export async function sendWhatsApp(p, db = createAdminClient()) {
  if (!whatsappConfigured()) throw new Error("WhatsApp is not connected yet (missing WHATSAPP_ACCESS_TOKEN or WHATSAPP_PHONE_NUMBER_ID).");
  let payload;
  if (p.template) {
    const components = [];
    if (p.template.bodyParams?.length) {
      components.push({ type: "body", parameters: p.template.bodyParams.map((t) => ({ type: "text", text: String(t ?? "").slice(0, 1000) || "-" })) });
    }
    if (p.template.buttonUrlParam) {
      components.push({ type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: p.template.buttonUrlParam }] });
    }
    payload = { to: p.phone, type: "template", template: { name: p.template.name, language: { code: p.template.language || "en" }, components } };
  } else {
    payload = { to: p.phone, type: "text", text: { preview_url: true, body: String(p.text ?? "").slice(0, 4096) } };
  }

  let waId = null;
  let error = null;
  try {
    waId = await callApi(payload);
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
  }
  await db.from("crm_wa_messages").insert({
    wa_message_id: waId,
    lead_id: p.leadId ?? null,
    phone: p.phone,
    direction: "out",
    msg_type: p.template ? "template" : "text",
    body: p.template ? (p.previewText ?? `Template: ${p.template.name}`) : String(p.text ?? ""),
    template_name: p.template?.name ?? null,
    status: error ? "failed" : "sent",
    error,
    origin: p.origin ?? "inbox",
    sent_by: p.sentBy ?? null,
  });
  if (error) throw new Error(error);
  return waId;
}

/** Has the guest written to us in the last 24 hours (free-text window open)? */
export async function serviceWindowOpen(db, phone) {
  const since = new Date(Date.now() - 24 * 3600000).toISOString();
  const { data } = await db.from("crm_wa_messages").select("id").eq("phone", phone).eq("direction", "in").gte("occurred_at", since).limit(1);
  return Boolean(data?.length);
}

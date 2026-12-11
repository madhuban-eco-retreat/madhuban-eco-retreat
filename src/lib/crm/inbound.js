import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { captureLead, logActivity } from "./leads";
import { metaLeadToLead, normalizePhone, googleLeadToLead } from "./core.mjs";
import { fetchMetaLead, metaLeadsConfigured } from "./meta-leads";
import { getCrmSettings } from "./context";

/** Words that mean "stop sending me offers". */
const OPT_OUT = /^\s*(stop|unsubscribe|band karo|bandh karo|no more|opt ?out)\s*[.!]*\s*$/i;

function messageText(m) {
  switch (m.type) {
    case "text": return m.text?.body ?? "";
    case "button": return m.button?.text ?? "";
    case "interactive": return m.interactive?.button_reply?.title ?? m.interactive?.list_reply?.title ?? "";
    case "image": return `[Photo] ${m.image?.caption ?? ""}`.trim();
    case "video": return `[Video] ${m.video?.caption ?? ""}`.trim();
    case "document": return `[Document] ${m.document?.filename ?? ""}`.trim();
    case "audio": return "[Voice note]";
    case "location": return `[Location] ${m.location?.name ?? ""} https://maps.google.com/?q=${m.location?.latitude},${m.location?.longitude}`;
    case "contacts": return "[Contact card]";
    case "sticker": return "[Sticker]";
    case "reaction": return `[Reaction ${m.reaction?.emoji ?? ""}]`;
    default: return `[${m.type}]`;
  }
}

const STATUS_RANK = { queued: 0, sent: 1, delivered: 2, read: 3, failed: 4 };

/**
 * Everything Meta posts to /api/crm/webhooks/meta: lead-form submissions
 * (object "page") and WhatsApp messages and delivery receipts (object
 * "whatsapp_business_account"). Parts that are switched off are ignored.
 */
export async function handleMetaWebhook(body) {
  const db = createAdminClient();
  const settings = await getCrmSettings(db);
  const results = { leads: 0, messages: 0, statuses: 0, ignored: 0 };

  for (const entry of body?.entry ?? []) {
    for (const change of entry?.changes ?? []) {
      const v = change?.value ?? {};

      if (body.object === "page" && change.field === "leadgen") {
        if (!settings.meta_leads_enabled || !metaLeadsConfigured() || !v.leadgen_id) { results.ignored++; continue; }
        const raw = await fetchMetaLead(String(v.leadgen_id));
        const lead = metaLeadToLead(raw);
        const { created_at, ...fields } = lead;
        await captureLead({
          lead: fields,
          activity: { kind: "form", body: `Filled the Meta lead form${raw.form_name ? ` “${raw.form_name}”` : ""}${raw.platform ? ` on ${raw.platform === "ig" ? "Instagram" : "Facebook"}` : ""}.`, meta: { leadgen_id: v.leadgen_id }, occurredAt: created_at },
        }, db);
        results.leads++;
        continue;
      }

      if (body.object === "whatsapp_business_account" && change.field === "messages") {
        if (!settings.whatsapp_enabled) { results.ignored++; continue; }
        const names = Object.fromEntries((v.contacts ?? []).map((c) => [c.wa_id, c.profile?.name]));

        for (const m of v.messages ?? []) {
          const phone = normalizePhone(m.from);
          if (!phone) continue;
          // Meta retries deliveries; a message we already have is done.
          const { data: seen } = await db.from("crm_wa_messages").select("id").eq("wa_message_id", m.id).maybeSingle();
          if (seen) continue;
          const text = messageText(m);
          const occurredAt = m.timestamp ? new Date(Number(m.timestamp) * 1000).toISOString() : new Date().toISOString();
          const { lead } = await captureLead({
            lead: { name: names[m.from] || "Unknown", phone, source: "whatsapp", interest: "other" },
            activity: { kind: "whatsapp_in", body: text, meta: { wa_message_id: m.id }, occurredAt },
          }, db);
          const { error } = await db.from("crm_wa_messages").insert({
            wa_message_id: m.id, lead_id: lead.id, phone, direction: "in", msg_type: m.type ?? "text",
            body: text, status: "received", origin: "inbox", occurred_at: occurredAt,
          });
          if (error && error.code !== "23505") console.error("[crm/whatsapp] store failed:", error.message);
          if (OPT_OUT.test(text) && !lead.marketing_opt_out) {
            await db.from("crm_leads").update({ marketing_opt_out: true }).eq("id", lead.id);
            await logActivity(db, lead.id, "system", "Asked to stop marketing messages. Removed from campaigns.");
          }
          // A reply to a campaign counts as "replied".
          await db.from("crm_campaign_recipients").update({ status: "replied" }).eq("lead_id", lead.id).in("status", ["sent", "delivered", "read"]);
          results.messages++;
        }

        for (const s of v.statuses ?? []) {
          if (!s.id || !(s.status in STATUS_RANK)) continue;
          const { data: msg } = await db.from("crm_wa_messages").select("id, status").eq("wa_message_id", s.id).maybeSingle();
          if (msg && (STATUS_RANK[s.status] > (STATUS_RANK[msg.status] ?? -1))) {
            await db.from("crm_wa_messages").update({ status: s.status, error: s.errors?.[0]?.title ?? null }).eq("id", msg.id);
          }
          await db.from("crm_campaign_recipients").update({ status: s.status, error: s.errors?.[0]?.title ?? null })
            .eq("wa_message_id", s.id).neq("status", "replied");
          results.statuses++;
        }
        continue;
      }
      results.ignored++;
    }
  }
  return results;
}

/**
 * A call on the business phone, reported by the free phone app.
 * @param {{ phone: string, direction: "missed" | "incoming" | "outgoing", occurredAt?: string, device?: string }} call
 */
export async function recordCall(call) {
  const db = createAdminClient();
  const phone = normalizePhone(call.phone);
  if (!phone) return { ignored: "not a phone number" };
  const occurredAt = call.occurredAt ?? new Date().toISOString();
  const label = { missed: "Missed call", incoming: "Incoming call (answered)", outgoing: "Outgoing call" }[call.direction];

  const { data: inserted, error } = await db.from("crm_calls")
    .insert({ phone, direction: call.direction, occurred_at: occurredAt, device: call.device ?? null })
    .select("id").single();
  if (error?.code === "23505") return { duplicate: true };
  if (error) throw error;

  const { lead } = await captureLead({
    lead: { phone, source: "call", interest: "other", name: "Unknown" },
    activity: { kind: call.direction === "missed" ? "call_missed" : "call_incoming", body: `${label} on the business number.`, occurredAt },
  }, db);
  const patch = { lead_id: lead.id };
  // Speaking to them clears any earlier missed calls from the Today list.
  if (call.direction !== "missed") {
    await db.from("crm_calls").update({ handled_at: occurredAt }).eq("phone", phone).eq("direction", "missed").is("handled_at", null);
    await db.from("crm_leads").update({ last_contacted_at: occurredAt }).eq("id", lead.id);
  }
  await db.from("crm_calls").update(patch).eq("id", inserted.id);
  return { leadId: lead.id };
}

/** Google Ads lead-form webhook. */
export async function handleGoogleLead(body) {
  const lead = googleLeadToLead(body);
  if (!lead.phone) return { ignored: "no phone" };
  const { lead: saved, created, duplicate } = await captureLead({
    lead,
    activity: { kind: "form", body: "Filled a Google Ads lead form.", meta: { google_lead_id: body.lead_id ?? null } },
  });
  return { leadId: saved.id, created, duplicate: Boolean(duplicate) };
}

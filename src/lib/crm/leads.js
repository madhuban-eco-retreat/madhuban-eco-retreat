import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { pickAssignee, normalizePhone } from "./core.mjs";
import { getCrmSettings } from "./context";

const LEAD_COLUMNS = ["name", "phone", "email", "city", "interest", "source", "source_detail", "utm", "form_answers", "external_ids", "booking_id"];

/** Append one entry to a lead's timeline. Never throws. */
export async function logActivity(db, leadId, kind, body, extra = {}) {
  const { error } = await db.from("crm_activities").insert({
    lead_id: leadId,
    kind,
    body: body ?? "",
    meta: extra.meta ?? {},
    actor_id: extra.actorId ?? null,
    actor_name: extra.actorName ?? null,
    occurred_at: extra.occurredAt ?? new Date().toISOString(),
  });
  if (error) console.error("[crm] activity insert failed:", error.message);
}

async function findExisting(db, lead) {
  if (lead.phone) {
    const { data } = await db.from("crm_leads").select("*").eq("phone", lead.phone).maybeSingle();
    if (data) return data;
  }
  for (const [key, value] of Object.entries(lead.external_ids ?? {})) {
    if (!value) continue;
    const { data } = await db.from("crm_leads").select("*").contains("external_ids", { [key]: value }).limit(1).maybeSingle();
    if (data) return data;
  }
  return null;
}

/** Pick the next salesperson and stamp them as just assigned. */
export async function autoAssign(db, settings, interest) {
  if (settings.assignment_mode === "none") return null;
  const { data: members } = await db.from("crm_members").select("user_id, receives_leads, is_active, lead_interests, last_assigned_at");
  const ownerId = pickAssignee(members ?? [], settings.assignment_mode, interest);
  if (ownerId) {
    await db.from("crm_members").update({ last_assigned_at: new Date().toISOString() }).eq("user_id", ownerId);
  }
  return ownerId;
}

/**
 * The one door every lead source comes through: Meta, Google Ads, website
 * forms, abandoned bookings, calls, WhatsApp, imports and staff.
 *
 * - Same phone (or same Meta/Google lead id) = same lead. New details fill
 *   gaps; nothing a salesperson typed is overwritten.
 * - A returning enquiry on a Lost or Booked lead reopens it as New.
 * - A brand-new lead is assigned to the next salesperson.
 *
 * @param {object} input
 * @param {object} input.lead      fields of crm_leads (phone already normalised or raw)
 * @param {{ kind: string, body: string, meta?: object, occurredAt?: string }} [input.activity]
 * @param {{ assign?: boolean, ownerId?: string | null, stage?: string, actorId?: string, actorName?: string, createdAt?: string }} [input.options]
 * @returns {Promise<{ lead: any, created: boolean, duplicate?: boolean }>}
 */
export async function captureLead({ lead: raw, activity, options = {} }, db = createAdminClient()) {
  const lead = { ...raw, phone: raw.phone ? normalizePhone(raw.phone) ?? null : null };
  if (!lead.phone && !Object.values(lead.external_ids ?? {}).some(Boolean)) {
    throw new Error("A lead needs a phone number");
  }

  const existing = await findExisting(db, lead);

  if (existing) {
    // Same Meta/Google lead delivered twice (webhooks retry): nothing to do.
    const sameExternal = Object.entries(lead.external_ids ?? {}).some(
      ([k, v]) => v && existing.external_ids?.[k] === v,
    );
    if (sameExternal && activity?.kind === "form") return { lead: existing, created: false, duplicate: true };

    const patch = {};
    for (const col of ["name", "email", "city", "source_detail", "booking_id"]) {
      const blank = !existing[col] || (col === "name" && existing.name === "Unknown");
      if (blank && lead[col]) patch[col] = lead[col];
    }
    if (existing.interest === "other" && lead.interest && lead.interest !== "other") patch.interest = lead.interest;
    if (lead.external_ids) patch.external_ids = { ...existing.external_ids, ...Object.fromEntries(Object.entries(lead.external_ids).filter(([, v]) => v)) };
    if (lead.form_answers?.length) patch.form_answers = [...(existing.form_answers ?? []), ...lead.form_answers].slice(-40);
    const reopens = activity && ["form", "call_missed", "call_incoming", "whatsapp_in", "booking"].includes(activity.kind);
    if (reopens && (existing.stage === "lost" || (existing.stage === "booked" && activity.kind === "form"))) {
      patch.stage = "new";
      patch.lost_reason = null;
      patch.call_attempts = 0;
    }
    let updated = existing;
    if (Object.keys(patch).length) {
      const { data, error } = await db.from("crm_leads").update(patch).eq("id", existing.id).select("*").single();
      if (error) throw error;
      updated = data;
    }
    if (activity) {
      await logActivity(db, existing.id, activity.kind, activity.body, { meta: activity.meta, occurredAt: activity.occurredAt, actorId: options.actorId, actorName: options.actorName });
      if (patch.stage === "new") await logActivity(db, existing.id, "stage", "Came back with a new enquiry, so the lead is open again.", {});
    }
    return { lead: updated, created: false };
  }

  const settings = await getCrmSettings(db);
  let ownerId = options.ownerId ?? null;
  if (!ownerId && options.assign !== false) ownerId = await autoAssign(db, settings, lead.interest ?? "other");

  const row = Object.fromEntries(LEAD_COLUMNS.filter((c) => lead[c] !== undefined).map((c) => [c, lead[c]]));
  row.owner_id = ownerId;
  if (options.stage) row.stage = options.stage;
  if (lead.lost_reason) row.lost_reason = lead.lost_reason;
  if (options.createdAt) row.created_at = options.createdAt;
  // New leads should be called within minutes.
  if (!options.stage || options.stage === "new") row.next_follow_up_at = new Date().toISOString();

  const { data: created, error } = await db.from("crm_leads").insert(row).select("*").single();
  if (error) {
    // Two deliveries racing on the same phone: the other one won, use it.
    if (error.code === "23505") return captureLead({ lead: raw, activity, options }, db);
    throw error;
  }
  if (activity) {
    await logActivity(db, created.id, activity.kind, activity.body, { meta: activity.meta, occurredAt: activity.occurredAt ?? options.createdAt, actorId: options.actorId, actorName: options.actorName });
  }
  if (ownerId) {
    const { data: m } = await db.from("crm_members").select("display_name").eq("user_id", ownerId).maybeSingle();
    await logActivity(db, created.id, "assign", `Assigned to ${m?.display_name ?? "a salesperson"}.`, {});
  }
  return { lead: created, created: true };
}

/** Find a lead by phone, or null. */
export async function leadByPhone(db, phone) {
  const p = normalizePhone(phone);
  if (!p) return null;
  const { data } = await db.from("crm_leads").select("*").eq("phone", p).maybeSingle();
  return data ?? null;
}

/** Map of user_id → display name for showing owners. */
export async function memberNames(db) {
  const { data } = await db.from("crm_members").select("user_id, display_name");
  return new Map((data ?? []).map((m) => [m.user_id, m.display_name]));
}

import "server-only";
import { cache } from "react";
import { NextResponse } from "next/server";
import { getSignedInUser, resolveAdminUser } from "@/lib/admin/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolveCrmRole, crmCan } from "./core.mjs";

const DEFAULT_SETTINGS = {
  meta_leads_enabled: false,
  google_ads_enabled: false,
  website_leads_enabled: true,
  abandoned_bookings_enabled: true,
  call_log_enabled: false,
  whatsapp_enabled: false,
  auto_whatsapp_not_answering: false,
  not_answering_template: "missed_your_call",
  journey_enabled: false,
  campaigns_enabled: false,
  assignment_mode: "round_robin",
  manager_can_export: false,
  google_review_url: null,
  tripadvisor_review_url: null,
  maps_url: null,
};

/**
 * The single settings row. Falls back to defaults (everything outward-facing
 * off) when the CRM migration has not been run yet, so the rest of the site
 * keeps working.
 */
export async function getCrmSettings(db = createAdminClient()) {
  const { data, error } = await db.from("crm_settings").select("*").eq("id", 1).maybeSingle();
  if (error || !data) return { ...DEFAULT_SETTINGS, _missing: true };
  return { ...DEFAULT_SETTINGS, ...data };
}

/**
 * Who is signed in and what they may do in the CRM. Cached per request so the
 * layout, the page and its components share one lookup.
 */
export const getCrmContext = cache(async () => {
  // The CRM lookups only need the user id, so they run alongside the admin
  // profile check instead of waiting for it — one database round trip, not two.
  const signedIn = await getSignedInUser();
  if (!signedIn) return null;
  const db = createAdminClient();
  const [{ user, profile, authorized }, { data: member }, settings] = await Promise.all([
    resolveAdminUser(),
    db.from("crm_members").select("*").eq("user_id", signedIn.id).maybeSingle(),
    getCrmSettings(db),
  ]);
  if (!user || !authorized) return null;
  const panelRole = profile?.role ?? "admin";
  const role = resolveCrmRole({ panelRole, member: member ?? null });
  return {
    user,
    role,
    member: member ?? null,
    name: member?.display_name ?? user.email?.split("@")[0] ?? "Staff",
    settings,
    db,
    can: (action) => crmCan(role, action, { managerCanExport: settings.manager_can_export }),
  };
});

/**
 * For API routes: the CRM context when the caller may do `action`, otherwise a
 * ready-made 401/403 response.
 * @returns {Promise<{ ctx: any, response?: undefined } | { ctx?: undefined, response: NextResponse }>}
 */
export async function requireCrm(action) {
  const ctx = await getCrmContext();
  if (!ctx) return { response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  if (!ctx.role || (action && !ctx.can(action))) {
    return { response: NextResponse.json({ error: "Your role cannot do this" }, { status: 403 }) };
  }
  return { ctx };
}

/** Whether this user may open this lead (sales staff only see their own). */
export function canSeeLead(ctx, lead) {
  if (!lead) return false;
  if (ctx.can("view_all_leads")) return true;
  return lead.owner_id === ctx.user.id || lead.owner_id === null;
}

/** Best-effort audit trail entry, same table the rest of the panel uses. */
export async function crmAudit(ctx, action, entityId, details = {}) {
  try {
    await ctx.db.from("audit_log").insert({
      admin_user_id: ctx.user.id,
      actor_email: ctx.user.email ?? null,
      action,
      entity_type: "crm_lead",
      entity_id: entityId,
      details,
    });
  } catch (error) {
    console.error(`[crm] audit write failed for ${action}:`, error);
  }
}

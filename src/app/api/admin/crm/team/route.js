import { NextResponse } from "next/server";
import { z } from "zod";
import { requireCrm, crmAudit } from "@/lib/crm/context";
import { INTEREST_KEYS } from "@/lib/crm/core.mjs";

const schema = z.object({
  user_id: z.string().uuid(),
  display_name: z.string().trim().min(1).max(60),
  crm_role: z.enum(["owner", "manager", "sales", "marketing", "front_desk"]).nullable(),
  receives_leads: z.boolean().default(false),
  lead_interests: z.array(z.enum(INTEREST_KEYS)).default([]),
  is_active: z.boolean().default(true),
});

/**
 * Set someone's CRM role. They must already have an admin-panel login
 * (a user_profiles row). crm_role null removes the CRM role, falling back to
 * the panel role (admin = owner, front desk = front desk, others = no CRM).
 */
export async function PUT(req) {
  const { ctx, response } = await requireCrm("manage_settings");
  if (response) return response;
  let body;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  const d = parsed.data;
  const { data: profile } = await ctx.db.from("user_profiles").select("user_id").eq("user_id", d.user_id).maybeSingle();
  if (!profile) return NextResponse.json({ error: "This person has no admin login yet" }, { status: 404 });
  if (d.user_id === ctx.user.id && d.crm_role !== "owner") {
    return NextResponse.json({ error: "You cannot remove your own owner access" }, { status: 400 });
  }
  if (d.crm_role === null) {
    await ctx.db.from("crm_members").delete().eq("user_id", d.user_id);
  } else {
    const { error } = await ctx.db.from("crm_members").upsert({
      user_id: d.user_id, display_name: d.display_name, crm_role: d.crm_role,
      receives_leads: d.receives_leads, lead_interests: d.lead_interests, is_active: d.is_active,
    }, { onConflict: "user_id" });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }
  await crmAudit(ctx, "crm.team.update", null, d);
  return NextResponse.json({ ok: true });
}

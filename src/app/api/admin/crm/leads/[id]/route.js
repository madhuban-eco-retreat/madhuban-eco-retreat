import { NextResponse } from "next/server";
import { z } from "zod";
import { requireCrm, canSeeLead, crmAudit } from "@/lib/crm/context";
import { logActivity } from "@/lib/crm/leads";
import { STAGE_KEYS, INTEREST_KEYS, stageLabel, interestLabel } from "@/lib/crm/core.mjs";

const schema = z.object({
  stage: z.enum(STAGE_KEYS).optional(),
  lost_reason: z.string().trim().max(120).nullable().optional(),
  owner_id: z.string().uuid().nullable().optional(),
  next_follow_up_at: z.string().datetime({ offset: true }).nullable().optional(),
  name: z.string().trim().min(1).max(100).optional(),
  email: z.string().trim().email().max(120).nullable().optional().or(z.literal("")),
  city: z.string().trim().max(80).nullable().optional(),
  interest: z.enum(INTEREST_KEYS).optional(),
}).strict();

export async function PATCH(req, { params }) {
  const { id } = await params;
  const { ctx, response } = await requireCrm("edit_leads");
  if (response) return response;
  const { data: lead } = await ctx.db.from("crm_leads").select("*").eq("id", id).maybeSingle();
  if (!lead || !canSeeLead(ctx, lead)) return NextResponse.json({ error: "Lead not found" }, { status: 404 });

  let body;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  const patch = { ...parsed.data };
  if (patch.email === "") patch.email = null;

  if ("owner_id" in patch && patch.owner_id !== lead.owner_id && !ctx.can("reassign_leads")) {
    // Sales staff may only pick up an unassigned lead for themselves.
    if (!(lead.owner_id === null && patch.owner_id === ctx.user.id)) {
      return NextResponse.json({ error: "Only a manager can reassign leads" }, { status: 403 });
    }
  }
  if (patch.stage === "lost" && !patch.lost_reason && !lead.lost_reason) {
    return NextResponse.json({ error: "Pick a reason the lead was lost" }, { status: 400 });
  }
  if (patch.stage && patch.stage !== "lost") patch.lost_reason = null;
  if (patch.stage === "lost" || patch.stage === "booked") patch.next_follow_up_at = null;

  const { data: updated, error } = await ctx.db.from("crm_leads").update(patch).eq("id", id).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const who = { actorId: ctx.user.id, actorName: ctx.name };
  if (patch.stage && patch.stage !== lead.stage) {
    await logActivity(ctx.db, id, "stage", `Stage changed from ${stageLabel(lead.stage)} to ${stageLabel(patch.stage)}${patch.lost_reason ? ` (${patch.lost_reason})` : ""}.`, who);
  }
  if ("owner_id" in patch && patch.owner_id !== lead.owner_id) {
    const { data: m } = patch.owner_id ? await ctx.db.from("crm_members").select("display_name").eq("user_id", patch.owner_id).maybeSingle() : { data: null };
    await logActivity(ctx.db, id, "assign", patch.owner_id ? `Assigned to ${m?.display_name ?? "a team member"}.` : "Unassigned.", who);
    await crmAudit(ctx, "crm.lead.reassign", id, { from: lead.owner_id, to: patch.owner_id });
  }
  if ("next_follow_up_at" in patch && patch.next_follow_up_at && patch.next_follow_up_at !== lead.next_follow_up_at) {
    const when = new Date(patch.next_follow_up_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
    await logActivity(ctx.db, id, "follow_up", `Next follow-up set for ${when}.`, who);
  }
  if (patch.interest && patch.interest !== lead.interest) {
    await logActivity(ctx.db, id, "system", `Interest changed to ${interestLabel(patch.interest)}.`, who);
  }
  return NextResponse.json(updated);
}

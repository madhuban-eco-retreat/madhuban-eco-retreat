import { NextResponse } from "next/server";
import { z } from "zod";
import { requireCrm, canSeeLead } from "@/lib/crm/context";
import { logActivity } from "@/lib/crm/leads";
import { sendWhatsApp, whatsappConfigured } from "@/lib/crm/whatsapp";
import { CALL_OUTCOMES, MAX_CALL_ATTEMPTS, followUpAt } from "@/lib/crm/core.mjs";

const schema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("note"), body: z.string().trim().min(1).max(4000) }),
  z.object({
    type: z.literal("call"),
    outcome: z.enum(Object.keys(CALL_OUTCOMES)),
    note: z.string().trim().max(2000).optional(),
    // A preset (in_2_hours, tomorrow_11, in_3_days, next_week, none) or an exact time.
    follow_up: z.string().max(40),
  }),
]);

/**
 * Add a note, or record what happened on a call and when to follow up.
 * Unanswered calls count up; after three the lead moves to "Not answering".
 * If switched on, an unanswered call sends the guest a WhatsApp template.
 */
export async function POST(req, { params }) {
  const { id } = await params;
  const { ctx, response } = await requireCrm("edit_leads");
  if (response) return response;
  const { data: lead } = await ctx.db.from("crm_leads").select("*").eq("id", id).maybeSingle();
  if (!lead || !canSeeLead(ctx, lead)) return NextResponse.json({ error: "Lead not found" }, { status: 404 });

  let body;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  const d = parsed.data;
  const who = { actorId: ctx.user.id, actorName: ctx.name };

  if (d.type === "note") {
    await logActivity(ctx.db, id, "note", d.body, who);
    return NextResponse.json({ ok: true });
  }

  const now = new Date().toISOString();
  const reached = d.outcome === "answered";
  const unanswered = d.outcome === "not_answered" || d.outcome === "busy";
  let next = null;
  if (d.follow_up && d.follow_up !== "none") {
    next = /^\d{4}-\d{2}-\d{2}T/.test(d.follow_up) ? new Date(d.follow_up).toISOString() : followUpAt(d.follow_up);
    if (!next || Number.isNaN(Date.parse(next))) return NextResponse.json({ error: "Pick a follow-up time" }, { status: 400 });
  }

  const patch = { next_follow_up_at: next, owner_id: lead.owner_id ?? ctx.user.id };
  if (reached) {
    patch.last_contacted_at = now;
    patch.call_attempts = 0;
    if (lead.stage === "new" || lead.stage === "not_answering") patch.stage = "contacted";
  } else if (unanswered) {
    patch.call_attempts = (lead.call_attempts ?? 0) + 1;
    if (patch.call_attempts >= MAX_CALL_ATTEMPTS && ["new", "contacted", "interested"].includes(lead.stage)) patch.stage = "not_answering";
  } else if (d.outcome === "wrong_number") {
    patch.stage = "lost";
    patch.lost_reason = "Not reachable";
    patch.next_follow_up_at = null;
  }
  if (d.follow_up === "none" && !patch.stage && !["booked", "lost"].includes(lead.stage)) {
    return NextResponse.json({ error: "Every open lead needs a next follow-up. Pick a time, or mark it Lost." }, { status: 400 });
  }

  await ctx.db.from("crm_leads").update(patch).eq("id", id);
  // Any missed calls from this number are now dealt with.
  if (lead.phone) {
    await ctx.db.from("crm_calls").update({ handled_at: now, handled_by: ctx.user.id }).eq("phone", lead.phone).eq("direction", "missed").is("handled_at", null);
  }
  const attemptText = unanswered ? ` (try ${patch.call_attempts})` : "";
  await logActivity(ctx.db, id, "call_outcome", `Called: ${CALL_OUTCOMES[d.outcome]}${attemptText}.${d.note ? ` ${d.note}` : ""}`, { ...who, meta: { outcome: d.outcome } });
  if (patch.stage && patch.stage !== lead.stage) {
    await logActivity(ctx.db, id, "stage", patch.stage === "not_answering" ? `No answer after ${patch.call_attempts} tries. Moved to Not answering.` : `Stage changed to ${patch.stage.replace("_", " ")}.`, who);
  }

  let whatsapp = null;
  const s = ctx.settings;
  if (unanswered && s.auto_whatsapp_not_answering && s.whatsapp_enabled && whatsappConfigured() && lead.phone) {
    try {
      await sendWhatsApp({
        phone: lead.phone, leadId: id, origin: "auto_not_answering", sentBy: ctx.user.id,
        template: { name: s.not_answering_template, language: "en", bodyParams: [lead.name?.split(" ")[0] || "there"] },
        previewText: "Automatic message: we tried calling about your Madhuban enquiry.",
      }, ctx.db);
      await logActivity(ctx.db, id, "whatsapp_out", "Automatic WhatsApp sent: we tried calling about your Madhuban enquiry.", {});
      whatsapp = "sent";
    } catch (e) {
      whatsapp = `failed: ${e instanceof Error ? e.message : e}`;
    }
  }
  return NextResponse.json({ ok: true, stage: patch.stage ?? lead.stage, whatsapp });
}

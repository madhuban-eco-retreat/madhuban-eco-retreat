import { NextResponse } from "next/server";
import { z } from "zod";
import { requireCrm, canSeeLead } from "@/lib/crm/context";
import { logActivity } from "@/lib/crm/leads";
import { sendWhatsApp, serviceWindowOpen } from "@/lib/crm/whatsapp";

const schema = z.object({
  leadId: z.string().uuid(),
  text: z.string().trim().min(1).max(4000).optional(),
  template: z.object({ name: z.string().regex(/^[a-z0-9_]{1,512}$/), language: z.string().max(10).default("en") }).optional(),
}).refine((d) => d.text || d.template, { message: "Type a message or pick a template" });

/** Reply to a guest from the inbox or the lead page. */
export async function POST(req) {
  const { ctx, response } = await requireCrm("send_whatsapp");
  if (response) return response;
  if (!ctx.settings.whatsapp_enabled) return NextResponse.json({ error: "WhatsApp is switched off in CRM settings" }, { status: 409 });
  let body;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  const { leadId, text, template } = parsed.data;

  const { data: lead } = await ctx.db.from("crm_leads").select("*").eq("id", leadId).maybeSingle();
  if (!lead?.phone || !canSeeLead(ctx, lead)) return NextResponse.json({ error: "Lead not found" }, { status: 404 });

  if (text && !template && !(await serviceWindowOpen(ctx.db, lead.phone))) {
    return NextResponse.json({ error: "The guest has not written in the last 24 hours, so WhatsApp only allows a template. Pick one from Templates." }, { status: 409 });
  }
  try {
    await sendWhatsApp({
      phone: lead.phone, leadId, sentBy: ctx.user.id, origin: "inbox", text,
      template: template ? { name: template.name, language: template.language, bodyParams: [lead.name?.split(" ")[0] || "there"] } : undefined,
      previewText: template ? `Template: ${template.name}` : undefined,
    }, ctx.db);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Could not send" }, { status: 502 });
  }
  await ctx.db.from("crm_leads").update({ last_contacted_at: new Date().toISOString(), owner_id: lead.owner_id ?? ctx.user.id }).eq("id", leadId);
  await logActivity(ctx.db, leadId, "whatsapp_out", text ?? `Template sent: ${template.name}`, { actorId: ctx.user.id, actorName: ctx.name });
  // Opening the chat and replying marks it read for the team.
  await ctx.db.from("crm_wa_messages").update({ read_by_staff_at: new Date().toISOString() }).eq("phone", lead.phone).eq("direction", "in").is("read_by_staff_at", null);
  return NextResponse.json({ ok: true });
}

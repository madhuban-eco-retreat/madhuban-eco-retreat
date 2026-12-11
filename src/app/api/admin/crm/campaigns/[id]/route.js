import { NextResponse } from "next/server";
import { z } from "zod";
import { requireCrm, crmAudit } from "@/lib/crm/context";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("schedule"), scheduled_at: z.string().datetime({ offset: true }) }),
  z.object({ action: z.literal("cancel") }),
]);

export async function PATCH(req, { params }) {
  const { id } = await params;
  const { ctx, response } = await requireCrm("manage_campaigns");
  if (response) return response;
  let body;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const { data: c } = await ctx.db.from("crm_campaigns").select("status").eq("id", id).maybeSingle();
  if (!c) return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
  if (parsed.data.action === "schedule") {
    if (c.status !== "draft" && c.status !== "cancelled") return NextResponse.json({ error: "Already scheduled or sent" }, { status: 409 });
    await ctx.db.from("crm_campaigns").update({ status: "scheduled", scheduled_at: parsed.data.scheduled_at }).eq("id", id);
  } else {
    if (c.status === "done") return NextResponse.json({ error: "Already sent" }, { status: 409 });
    await ctx.db.from("crm_campaigns").update({ status: "cancelled" }).eq("id", id);
    await ctx.db.from("crm_campaign_recipients").update({ status: "skipped", error: "Campaign cancelled" }).eq("campaign_id", id).eq("status", "pending");
  }
  await crmAudit(ctx, `crm.campaign.${parsed.data.action}`, null, { id });
  return NextResponse.json({ ok: true });
}

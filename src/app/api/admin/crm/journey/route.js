import { NextResponse } from "next/server";
import { z } from "zod";
import { requireCrm, crmAudit } from "@/lib/crm/context";

const stepSchema = z.object({
  action: z.literal("step"),
  step_key: z.enum(["confirmation", "reminder", "welcome", "review"]),
  enabled: z.boolean().optional(),
  template_name: z.string().regex(/^[a-z0-9_]{1,512}$/).optional(),
  template_language: z.string().max(10).optional(),
});
const skipSchema = z.object({
  action: z.literal("skip"),
  booking_id: z.string().uuid(),
  step_key: z.enum(["confirmation", "reminder", "welcome", "review"]),
  undo: z.boolean().optional(),
});

/** Turn a guest message on/off, change its template, or skip it for one booking. */
export async function POST(req) {
  let body;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  if (body?.action === "skip") {
    const { ctx, response } = await requireCrm("view_journey");
    if (response) return response;
    const p = skipSchema.safeParse(body);
    if (!p.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    if (p.data.undo) {
      await ctx.db.from("crm_journey_log").delete().eq("booking_id", p.data.booking_id).eq("step_key", p.data.step_key).eq("status", "skipped");
    } else {
      const { error } = await ctx.db.from("crm_journey_log").insert({ booking_id: p.data.booking_id, step_key: p.data.step_key, status: "skipped", skipped_by: ctx.user.id });
      if (error && error.code !== "23505") return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  }
  const { ctx, response } = await requireCrm("manage_journey");
  if (response) return response;
  const p = stepSchema.safeParse(body);
  if (!p.success) return NextResponse.json({ error: p.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  const { action: _a, step_key, ...patch } = p.data;
  const { error } = await ctx.db.from("crm_journey_steps").update(patch).eq("step_key", step_key);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await crmAudit(ctx, "crm.journey.update", null, p.data);
  return NextResponse.json({ ok: true });
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { requireCrm, crmAudit } from "@/lib/crm/context";
import { audienceSchema } from "@/lib/crm/audience";

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  template_name: z.string().regex(/^[a-z0-9_]{1,512}$/, "Template names use lowercase letters, numbers and _"),
  template_language: z.string().max(10).default("en"),
  audience: audienceSchema,
  scheduled_at: z.string().datetime({ offset: true }).nullable(),
});

/** Create a campaign: saved as a draft, or scheduled when a time is given. */
export async function POST(req) {
  const { ctx, response } = await requireCrm("manage_campaigns");
  if (response) return response;
  let body;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  const d = parsed.data;
  const { data, error } = await ctx.db.from("crm_campaigns").insert({
    ...d,
    status: d.scheduled_at ? "scheduled" : "draft",
    created_by: ctx.user.id,
  }).select("id").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await crmAudit(ctx, "crm.campaign.create", null, { id: data.id, name: d.name, scheduled: Boolean(d.scheduled_at) });
  return NextResponse.json(data, { status: 201 });
}

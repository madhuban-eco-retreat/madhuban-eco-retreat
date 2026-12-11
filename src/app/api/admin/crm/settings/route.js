import { NextResponse } from "next/server";
import { z } from "zod";
import { requireCrm, crmAudit } from "@/lib/crm/context";

const url = z.string().trim().url().max(500).nullable().or(z.literal(""));
const schema = z.object({
  meta_leads_enabled: z.boolean(),
  google_ads_enabled: z.boolean(),
  website_leads_enabled: z.boolean(),
  abandoned_bookings_enabled: z.boolean(),
  call_log_enabled: z.boolean(),
  whatsapp_enabled: z.boolean(),
  auto_whatsapp_not_answering: z.boolean(),
  not_answering_template: z.string().regex(/^[a-z0-9_]{1,512}$/, "Template names use lowercase letters, numbers and _"),
  journey_enabled: z.boolean(),
  campaigns_enabled: z.boolean(),
  assignment_mode: z.enum(["round_robin", "by_interest", "none"]),
  manager_can_export: z.boolean(),
  google_review_url: url,
  tripadvisor_review_url: url,
  maps_url: url,
}).partial().strict();

export async function PATCH(req) {
  const { ctx, response } = await requireCrm("manage_settings");
  if (response) return response;
  let body;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  const patch = Object.fromEntries(Object.entries(parsed.data).map(([k, v]) => [k, v === "" ? null : v]));
  const { data, error } = await ctx.db.from("crm_settings").update(patch).eq("id", 1).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await crmAudit(ctx, "crm.settings.update", null, patch);
  return NextResponse.json(data);
}

import { NextResponse } from "next/server";
import { requireCrm } from "@/lib/crm/context";
import { audienceSchema } from "@/lib/crm/audience";
import { audienceQuery } from "@/lib/crm/automation";

/** How many people a campaign audience would reach (opt-outs excluded). */
export async function POST(req) {
  const { ctx, response } = await requireCrm("view_campaigns");
  if (response) return response;
  let body;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const parsed = audienceSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid audience" }, { status: 400 });
  const { count, error } = await audienceQuery(ctx.db, parsed.data, { countOnly: true });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const { count: optedOut } = await ctx.db.from("crm_leads").select("id", { count: "exact", head: true }).eq("marketing_opt_out", true);
  return NextResponse.json({ count: count ?? 0, optedOut: optedOut ?? 0 });
}

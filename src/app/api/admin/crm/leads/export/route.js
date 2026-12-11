import { NextResponse } from "next/server";
import { requireCrm, crmAudit } from "@/lib/crm/context";
import { readLeadFilters, applyLeadFilters } from "@/lib/crm/queries";
import { memberNames } from "@/lib/crm/leads";
import { toCsv, formatPhone, stageLabel, sourceLabel, interestLabel } from "@/lib/crm/core.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const fmt = (iso) => (iso ? new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "");

/**
 * Download the current Leads view (same filters) as a file Excel opens
 * directly, with full phone numbers. Owner only (or the manager when allowed
 * in CRM settings). Every download is written to the Audit Log.
 */
export async function GET(req) {
  const { ctx, response } = await requireCrm("export_leads");
  if (response) return response;
  const filters = readLeadFilters(Object.fromEntries(req.nextUrl.searchParams));
  const names = await memberNames(ctx.db);

  const rows = [];
  for (let from = 0; from < 50000; from += 1000) {
    const { data, error } = await applyLeadFilters(ctx.db.from("crm_leads").select("*"), filters, ctx)
      .order("created_at", { ascending: false }).range(from, from + 999);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    rows.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }

  const csv = toCsv(
    ["Name", "Phone", "WhatsApp link", "Email", "City", "Interest", "Source", "Campaign / form", "Stage", "Lost reason", "Owner", "Next follow-up", "Last contacted", "Call attempts", "Opted out of marketing", "Created", "Form answers"],
    rows.map((l) => [
      l.name, l.phone ? formatPhone(l.phone) : "", l.phone ? `https://wa.me/${l.phone}` : "", l.email, l.city,
      interestLabel(l.interest), sourceLabel(l.source), l.source_detail, stageLabel(l.stage), l.lost_reason,
      names.get(l.owner_id) ?? "", fmt(l.next_follow_up_at), fmt(l.last_contacted_at), l.call_attempts,
      l.marketing_opt_out ? "Yes" : "", fmt(l.created_at),
      (l.form_answers ?? []).map((a) => `${a.q}: ${a.a}`).join(" | "),
    ]),
  );
  await crmAudit(ctx, "crm.leads.export", null, { rows: rows.length, filters });
  const stamp = new Date().toISOString().slice(0, 10);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="madhuban-leads-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

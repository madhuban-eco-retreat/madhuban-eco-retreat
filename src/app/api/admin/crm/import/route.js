import { NextResponse } from "next/server";
import { z } from "zod";
import { requireCrm, crmAudit } from "@/lib/crm/context";
import { captureLead, logActivity } from "@/lib/crm/leads";
import { mapHeaders, rowToLead } from "@/lib/crm/core.mjs";

export const runtime = "nodejs";
export const maxDuration = 60;

const schema = z.object({
  headers: z.array(z.string().max(200)).min(1).max(80),
  rows: z.array(z.array(z.string().max(5000)).max(80)).min(1).max(300),
  label: z.string().trim().max(120).optional(),
});

/**
 * Import a batch of up to 300 spreadsheet rows. The screen sends a big file in
 * batches. Same phone = same lead, so importing a sheet twice does not create
 * duplicates; rows already imported are skipped.
 */
export async function POST(req) {
  const { ctx, response } = await requireCrm("import_leads");
  if (response) return response;
  let body;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  const { headers, rows, label } = parsed.data;

  const map = mapHeaders(headers);
  if (map.phone === undefined) return NextResponse.json({ error: "No phone column found. Name a column Phone or Mobile." }, { status: 400 });

  const { data: members } = await ctx.db.from("crm_members").select("user_id, display_name");
  const findMember = (name) => {
    if (!name) return null;
    const n = name.trim().toLowerCase();
    const m = (members ?? []).find((x) => x.display_name.toLowerCase() === n)
      ?? (members ?? []).find((x) => x.display_name.toLowerCase().split(/\s+/)[0] === n.split(/\s+/)[0]);
    return m?.user_id ?? null;
  };

  const result = { created: 0, merged: 0, skipped: 0, noPhone: 0, errors: [] };
  for (const [i, row] of rows.entries()) {
    const r = rowToLead(row, map, { tabName: label });
    if (!r) { result.noPhone++; continue; }
    const rowKey = Object.values(r.lead.external_ids)[0] ?? `${r.lead.phone}|${r.createdAt ?? ""}|${label ?? ""}`;
    try {
      const { data: seen } = await ctx.db.from("crm_activities").select("id").eq("kind", "import").contains("meta", { row_key: rowKey }).limit(1);
      if (seen?.length) { result.skipped++; continue; }
      const ownerId = findMember(r.calledBy);
      const { lead, created } = await captureLead({
        lead: r.lead,
        activity: { kind: "import", body: `Imported from ${label || "a spreadsheet"}${r.calledBy ? ` (called by ${r.calledBy})` : ""}.`, meta: { row_key: rowKey }, occurredAt: r.createdAt ?? undefined },
        options: { assign: false, ownerId, stage: r.lead.stage, createdAt: r.createdAt ?? undefined, actorId: ctx.user.id, actorName: ctx.name },
      }, ctx.db);
      if (created) {
        result.created++;
        // Imported open leads have no follow-up time yet; leave it empty so
        // they do not all flood today's list at once.
        await ctx.db.from("crm_leads").update({ next_follow_up_at: null }).eq("id", lead.id);
      } else result.merged++;
      for (const note of r.notes) await logActivity(ctx.db, lead.id, "note", note, { actorName: r.calledBy ?? "Sheet", occurredAt: r.createdAt ?? undefined });
    } catch (e) {
      if (result.errors.length < 20) result.errors.push(`Row ${i + 1}: ${e instanceof Error ? e.message : e}`);
    }
  }
  await crmAudit(ctx, "crm.leads.import", null, { label, rows: rows.length, ...result, errors: result.errors.length });
  return NextResponse.json(result);
}

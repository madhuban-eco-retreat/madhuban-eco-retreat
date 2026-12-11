import { NextResponse } from "next/server";
import { z } from "zod";
import { requireCrm } from "@/lib/crm/context";
import { openSpreadsheet } from "@/lib/sheets";

export const runtime = "nodejs";
export const maxDuration = 60;

const schema = z.object({ sheet: z.string().trim().min(10).max(300), tab: z.string().max(120).optional() });

/**
 * Read a Google Sheet for import. Without `tab`: list its tabs. With `tab`:
 * return that tab's rows. The sheet must be shared (Viewer is enough) with the
 * website's Google service account email.
 */
export async function POST(req) {
  const { response } = await requireCrm("import_leads");
  if (response) return response;
  let body;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Paste the Google Sheet link" }, { status: 400 });
  const id = parsed.data.sheet.match(/\/d\/([a-zA-Z0-9-_]{20,})/)?.[1] ?? (/^[a-zA-Z0-9-_]{20,}$/.test(parsed.data.sheet) ? parsed.data.sheet : null);
  if (!id) return NextResponse.json({ error: "That does not look like a Google Sheet link" }, { status: 400 });

  let doc;
  try {
    doc = await openSpreadsheet(id);
  } catch (e) {
    const who = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL ?? "the website's service account";
    return NextResponse.json({ error: `Could not open the sheet. Share it with ${who} (Viewer), then try again.`, detail: e instanceof Error ? e.message : String(e) }, { status: 400 });
  }
  if (!parsed.data.tab) {
    return NextResponse.json({ title: doc.title, tabs: doc.sheetsByIndex.filter((s) => !s.hidden).map((s) => ({ title: s.title, rows: s.rowCount })) });
  }
  const sheet = doc.sheetsByTitle[parsed.data.tab];
  if (!sheet) return NextResponse.json({ error: "Tab not found" }, { status: 404 });
  const values = (await sheet.getCellsInRange(`A1:AZ${Math.min(sheet.rowCount, 20000)}`)) ?? [];
  const [headers = [], ...rows] = values.map((r) => (r ?? []).map((v) => (v === null || v === undefined ? "" : String(v))));
  return NextResponse.json({ headers, rows: rows.filter((r) => r.some((v) => v.trim())) });
}

import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { recordCall } from "@/lib/crm/inbound";
import { getCrmSettings } from "@/lib/crm/context";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Missed and incoming calls from the business phone.
 *
 * A free automation app on the Android phone (MacroDroid or IFTTT) sends:
 *   POST https://<site>/api/crm/webhooks/call-log
 *   Header  x-crm-key: <CRM_CALL_LOG_KEY>
 *   Body    { "phone": "{call_number}", "type": "missed" | "incoming" | "outgoing" }
 * The key may also go in the URL as ?key=... for apps that cannot set headers.
 */
const schema = z.object({
  phone: z.string().min(5).max(40),
  type: z.enum(["missed", "incoming", "outgoing"]),
  time: z.string().max(40).optional(),
  device: z.string().max(60).optional(),
});

function keyMatches(given) {
  const expected = process.env.CRM_CALL_LOG_KEY;
  if (!expected || !given || given.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}

export async function POST(req) {
  const given = req.headers.get("x-crm-key") ?? req.nextUrl.searchParams.get("key");
  if (!keyMatches(given)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const settings = await getCrmSettings();
  if (!settings.call_log_enabled) return NextResponse.json({ ok: true, ignored: "call log is switched off" });

  let body;
  try {
    const ct = req.headers.get("content-type") ?? "";
    body = ct.includes("application/json") ? await req.json() : Object.fromEntries(new URLSearchParams(await req.text()));
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });

  const t = parsed.data.time ? Date.parse(parsed.data.time) : NaN;
  // Ignore clocks that are far off; use the time we received it instead.
  const occurredAt = Number.isFinite(t) && Math.abs(Date.now() - t) < 7 * 86400000 ? new Date(t).toISOString() : undefined;
  try {
    const result = await recordCall({ phone: parsed.data.phone, direction: parsed.data.type, occurredAt, device: parsed.data.device });
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[crm/webhooks/call-log]", err);
    return NextResponse.json({ error: "Could not save call" }, { status: 500 });
  }
}

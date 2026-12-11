import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { handleGoogleLead } from "@/lib/crm/inbound";
import { getCrmSettings } from "@/lib/crm/context";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Google Ads lead-form extension webhook.
 * In Google Ads › Lead form › Lead delivery › Webhook:
 *   URL  https://<site>/api/crm/webhooks/google-ads
 *   Key  the GOOGLE_ADS_WEBHOOK_KEY env var (Google sends it back as google_key)
 */
export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const expected = process.env.GOOGLE_ADS_WEBHOOK_KEY ?? "";
  const given = typeof body?.google_key === "string" ? body.google_key : "";
  if (!expected || given.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(given), Buffer.from(expected))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  // Google's "Send test data" button: acknowledge without saving.
  if (body.is_test) return NextResponse.json({ ok: true, test: true });

  const settings = await getCrmSettings();
  if (!settings.google_ads_enabled) return NextResponse.json({ ok: true, ignored: "Google Ads leads are switched off" });
  try {
    return NextResponse.json({ ok: true, ...(await handleGoogleLead(body)) });
  } catch (err) {
    console.error("[crm/webhooks/google-ads]", err);
    return NextResponse.json({ error: "Could not save lead" }, { status: 500 });
  }
}

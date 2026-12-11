import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCrmSettings } from "@/lib/crm/context";
import { syncBookings, runJourney, runCampaigns } from "@/lib/crm/automation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * CRM background jobs. Call every 15 minutes with
 *   Authorization: Bearer <CRON_SECRET>
 * Vercel's free plan only runs its own cron once a day, so this is called by a
 * free external scheduler (cron-job.org) or Supabase pg_cron — see
 * docs/crm-setup.md. Each part checks its own on/off switch.
 */
async function run(req) {
  const secret = process.env.CRON_SECRET ?? "";
  const given = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!secret || given.length !== secret.length || !crypto.timingSafeEqual(Buffer.from(given), Buffer.from(secret))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const db = createAdminClient();
  const settings = await getCrmSettings(db);
  if (settings._missing) return NextResponse.json({ ok: true, skipped: "CRM tables not created yet" });

  const result = {};
  for (const [name, job] of [["bookings", syncBookings], ["journey", runJourney], ["campaigns", runCampaigns]]) {
    try {
      result[name] = await job(db, settings);
    } catch (err) {
      console.error(`[cron/crm] ${name} failed:`, err);
      result[name] = { error: err instanceof Error ? err.message : String(err) };
    }
  }
  return NextResponse.json({ ok: true, ...result });
}

export const GET = run;
export const POST = run;

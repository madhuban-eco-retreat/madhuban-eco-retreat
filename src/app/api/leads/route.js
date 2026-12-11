import { NextResponse } from "next/server";
import { appendLead } from "@/lib/sheets";
import { checkRateLimit } from "@/lib/ratelimit";
import { captureWebsiteLead } from "@/lib/crm/website";

// Public endpoint that writes to a Google Sheet: cap every field so one request
// cannot stuff the sheet, and rate-limit per IP like the other public routes.
const clip = (v, n = 200) => (typeof v === "string" ? v.trim().slice(0, n) : "");

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function cleanPhone(raw) {
  if (typeof raw !== "string") return "";
  return raw.replace(/[^\d+]/g, "");
}

function generateLeadId() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export async function POST(request) {
  const rl = await checkRateLimit(request);
  if (rl.limited) {
    return NextResponse.json(
      { success: false, error: "Too many requests. Please try again later." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfter) } },
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid JSON" },
      { status: 400 },
    );
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { success: false, error: "Invalid body" },
      { status: 400 },
    );
  }

  const name = clip(body.name, 100);
  const phone = cleanPhone(body.phone).slice(0, 20);
  const digits = phone.replace(/\D/g, "");

  if (!name) {
    return NextResponse.json(
      { success: false, error: "Name is required" },
      { status: 400 },
    );
  }
  if (digits.length < 10) {
    return NextResponse.json(
      { success: false, error: "Valid phone is required" },
      { status: 400 },
    );
  }

  const xff = request.headers.get("x-forwarded-for") || "";
  const ipAddress = xff.split(",")[0]?.trim() || "";

  const leadId = generateLeadId();

  try {
    await appendLead({
      timestamp: new Date().toISOString(),
      name,
      phone,
      package: clip(body.package),
      stayType: clip(body.stayType),
      checkin: clip(body.checkin),
      guests: clip(body.guests),
      estimate: clip(body.estimate),
      utmSource: clip(body.utmSource),
      utmMedium: clip(body.utmMedium),
      utmCampaign: clip(body.utmCampaign),
      utmTerm: clip(body.utmTerm),
      utmContent: clip(body.utmContent),
      gclid: clip(body.gclid),
      wbraid: clip(body.wbraid),
      gbraid: clip(body.gbraid),
      landingPage: clip(body.landingPage),
      userAgent: clip(body.userAgent),
      ipAddress,
      status: "new",
    });
  } catch (err) {
    console.error("[LEAD CAPTURE]", err);
    return NextResponse.json(
      { success: false, error: "Could not save lead" },
      { status: 500 },
    );
  }

  // Copy into the CRM as well. The Sheet stays the record of truth for now, so
  // a CRM problem is logged and never fails the guest's enquiry.
  await captureWebsiteLead({
    name,
    phone,
    package: clip(body.package),
    stayType: clip(body.stayType),
    checkin: clip(body.checkin),
    guests: clip(body.guests),
    estimate: clip(body.estimate),
    landingPage: clip(body.landingPage),
    utm: {
      source: clip(body.utmSource),
      medium: clip(body.utmMedium),
      campaign: clip(body.utmCampaign),
      term: clip(body.utmTerm),
      content: clip(body.utmContent),
      gclid: clip(body.gclid),
      wbraid: clip(body.wbraid),
      gbraid: clip(body.gbraid),
    },
  });

  return NextResponse.json({ success: true, leadId });
}

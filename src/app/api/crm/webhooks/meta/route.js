import { NextResponse } from "next/server";
import { verifyMetaSignature, verifyWebhookChallenge } from "@/lib/crm/whatsapp";
import { handleMetaWebhook } from "@/lib/crm/inbound";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * One webhook URL for the Meta app, subscribed to:
 *  - Page › leadgen                         (Meta lead-form submissions)
 *  - WhatsApp Business Account › messages   (incoming chats + delivery receipts)
 *
 * Callback URL: https://<site>/api/crm/webhooks/meta
 * Verify token: the META_VERIFY_TOKEN env var
 */
export async function GET(req) {
  const challenge = verifyWebhookChallenge(req.nextUrl.searchParams);
  if (challenge === null) return new NextResponse("Forbidden", { status: 403 });
  return new NextResponse(challenge, { status: 200, headers: { "Content-Type": "text/plain" } });
}

export async function POST(req) {
  const raw = await req.text();
  if (!verifyMetaSignature(raw, req.headers.get("x-hub-signature-256"))) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  try {
    const result = await handleMetaWebhook(body);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    // 500 makes Meta retry later, which is what we want for a transient failure.
    console.error("[crm/webhooks/meta]", err);
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }
}

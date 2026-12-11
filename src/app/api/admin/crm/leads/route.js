import { NextResponse } from "next/server";
import { z } from "zod";
import { requireCrm } from "@/lib/crm/context";
import { captureLead } from "@/lib/crm/leads";
import { INTEREST_KEYS, SOURCE_KEYS, normalizePhone } from "@/lib/crm/core.mjs";

const schema = z.object({
  name: z.string().trim().min(1).max(100),
  phone: z.string().trim().min(5).max(30),
  email: z.string().trim().email().max(120).optional().or(z.literal("")),
  city: z.string().trim().max(80).optional(),
  interest: z.enum(INTEREST_KEYS),
  source: z.enum(SOURCE_KEYS).default("manual"),
  note: z.string().trim().max(2000).optional(),
});

/** Staff add a lead by hand (walk-in, referral, phone enquiry on a personal number). */
export async function POST(req) {
  const { ctx, response } = await requireCrm("edit_leads");
  if (response) return response;
  let body;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  const d = parsed.data;
  if (!normalizePhone(d.phone)) return NextResponse.json({ error: "That does not look like a phone number" }, { status: 400 });
  const { lead, created } = await captureLead({
    lead: { name: d.name, phone: d.phone, email: d.email || null, city: d.city || null, interest: d.interest, source: d.source },
    activity: { kind: "note", body: d.note ? d.note : `Added by ${ctx.name}.` },
    options: { actorId: ctx.user.id, actorName: ctx.name, ownerId: ctx.role === "sales" ? ctx.user.id : null },
  }, ctx.db);
  return NextResponse.json({ id: lead.id, created }, { status: created ? 201 : 200 });
}

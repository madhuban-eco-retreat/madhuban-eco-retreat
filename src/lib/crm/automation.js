import "server-only";
import { captureLead, logActivity } from "./leads";
import { sendWhatsApp, whatsappConfigured } from "./whatsapp";
import { normalizePhone } from "./core.mjs";

const IST_MS = 330 * 60000;

/** yyyy-mm-dd for today + n days, in India time. */
export function istDate(daysAhead = 0, now = new Date()) {
  const d = new Date(now.getTime() + IST_MS + daysAhead * 86400000);
  return d.toISOString().slice(0, 10);
}
export function istHour(now = new Date()) {
  return new Date(now.getTime() + IST_MS).getUTCHours();
}
const prettyDate = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
const firstName = (name) => String(name ?? "").trim().split(/\s+/)[0] || "there";
const one = (v) => (Array.isArray(v) ? v[0] : v);

const BOOKING_SELECT = "id, booking_ref, guest_id, checkin, checkout, status, payment_status, total_amount, created_at, num_adults, num_children, guests!guest_id ( name, email, mobile ), rooms!room_id ( name )";

/**
 * Bookings left at the payment page become leads ("Left booking"), and leads
 * who complete a booking move to Booked.
 */
export async function syncBookings(db, settings) {
  const out = { abandoned: 0, booked: 0 };
  const now = Date.now();

  if (settings.abandoned_bookings_enabled) {
    const { data: pending } = await db.from("bookings").select(BOOKING_SELECT)
      .eq("status", "PENDING_PAYMENT")
      .lte("created_at", new Date(now - 30 * 60000).toISOString())
      .gte("created_at", new Date(now - 3 * 86400000).toISOString())
      .limit(100);
    for (const b of pending ?? []) {
      const guest = one(b.guests);
      const phone = normalizePhone(guest?.mobile);
      if (!phone) continue;
      const { data: seen } = await db.from("crm_leads").select("id").contains("external_ids", { abandoned_booking_id: b.id }).limit(1);
      if (seen?.length) continue;
      // Paid in the meantime under another booking row? Then it is not abandoned.
      const { data: paid } = await db.from("bookings").select("id").eq("guest_id", b.guest_id).eq("checkin", b.checkin)
        .in("status", ["CONFIRMED", "CHECKED_IN", "CHECKED_OUT"]).limit(1);
      if (paid?.length) continue;
      const room = one(b.rooms)?.name ?? "a room";
      const amount = `₹${Number(b.total_amount ?? 0).toLocaleString("en-IN")}`;
      await captureLead({
        lead: {
          name: guest?.name || "Unknown", phone, email: guest?.email ?? null, interest: "resort", source: "booking_abandoned",
          source_detail: `${room} · ${b.checkin} to ${b.checkout} · ${amount}`,
          form_answers: [{ q: "Room", a: room }, { q: "Dates", a: `${prettyDate(b.checkin)} – ${prettyDate(b.checkout)}` }, { q: "Guests", a: `${b.num_adults ?? 0} adults, ${b.num_children ?? 0} children` }, { q: "Amount", a: amount }],
          external_ids: { abandoned_booking_id: b.id },
          booking_id: b.id,
        },
        activity: { kind: "booking", body: `Started booking ${room} for ${prettyDate(b.checkin)} – ${prettyDate(b.checkout)} (${amount}, ref ${b.booking_ref}) but left at the payment page.`, occurredAt: b.created_at },
      }, db);
      out.abandoned++;
    }
  }

  const { data: confirmed } = await db.from("bookings").select(BOOKING_SELECT)
    .in("status", ["CONFIRMED", "CHECKED_IN", "CHECKED_OUT"])
    .gte("created_at", new Date(now - 7 * 86400000).toISOString())
    .limit(200);
  for (const b of confirmed ?? []) {
    const phone = normalizePhone(one(b.guests)?.mobile);
    if (!phone) continue;
    const { data: lead } = await db.from("crm_leads").select("id, stage, booking_id").eq("phone", phone).maybeSingle();
    if (!lead || (lead.stage === "booked" && lead.booking_id === b.id)) continue;
    await db.from("crm_leads").update({ stage: "booked", booking_id: b.id, next_follow_up_at: null, lost_reason: null }).eq("id", lead.id);
    await logActivity(db, lead.id, "booking", `Booked ${one(b.rooms)?.name ?? "a room"} for ${prettyDate(b.checkin)} – ${prettyDate(b.checkout)} (ref ${b.booking_ref}).`, { meta: { booking_id: b.id } });
    out.booked++;
  }
  return out;
}

/**
 * Guest messages: confirmation, 2-day reminder, check-in morning welcome and
 * check-out evening review request. Each booking gets each step once (the
 * journey log's primary key guarantees it, even if two runs overlap).
 * Rooms booked together (same guest, same check-in) get one message.
 */
export async function runJourney(db, settings, now = new Date()) {
  const out = { sent: 0, failed: 0 };
  if (!settings.journey_enabled || !settings.whatsapp_enabled || !whatsappConfigured()) return out;
  const { data: steps } = await db.from("crm_journey_steps").select("*").eq("enabled", true);
  const hour = istHour(now);

  for (const step of steps ?? []) {
    let q = db.from("bookings").select(BOOKING_SELECT);
    if (step.step_key === "confirmation") {
      q = q.eq("status", "CONFIRMED").gte("created_at", new Date(now.getTime() - 2 * 86400000).toISOString());
    } else if (step.step_key === "reminder") {
      if (hour < 10) continue;
      q = q.eq("status", "CONFIRMED").eq("checkin", istDate(2, now));
    } else if (step.step_key === "welcome") {
      if (hour < 8) continue;
      q = q.in("status", ["CONFIRMED", "CHECKED_IN"]).eq("checkin", istDate(0, now));
    } else if (step.step_key === "review") {
      if (hour < 20) continue;
      q = q.in("status", ["CONFIRMED", "CHECKED_IN", "CHECKED_OUT"]).eq("checkout", istDate(0, now));
    } else continue;

    const { data: bookings } = await q.limit(100);
    if (!bookings?.length) continue;
    const { data: logged } = await db.from("crm_journey_log").select("booking_id").eq("step_key", step.step_key).in("booking_id", bookings.map((b) => b.id));
    const done = new Set((logged ?? []).map((l) => l.booking_id));

    const groups = new Map();
    for (const b of bookings) {
      if (done.has(b.id)) continue;
      const key = `${b.guest_id}|${b.checkin}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(b);
    }

    for (const group of groups.values()) {
      const b = group[0];
      const guest = one(b.guests);
      const phone = normalizePhone(guest?.mobile);
      const ids = group.map((g) => g.id);
      const rooms = [...new Set(group.map((g) => one(g.rooms)?.name).filter(Boolean))].join(" + ") || "your room";
      // Claim the step first so a parallel run cannot send it twice.
      const { error: claimErr } = await db.from("crm_journey_log").insert(ids.map((id) => ({ booking_id: id, step_key: step.step_key, status: phone ? "sent" : "skipped", error: phone ? null : "No mobile number" })));
      if (claimErr) continue;
      if (!phone) continue;

      const name = firstName(guest?.name);
      const params = {
        confirmation: [name, rooms, prettyDate(b.checkin), prettyDate(b.checkout), group.map((g) => g.booking_ref).join(", "), `₹${group.reduce((s, g) => s + Number(g.total_amount ?? 0), 0).toLocaleString("en-IN")}`],
        reminder: [name, prettyDate(b.checkin), rooms],
        welcome: [name, rooms, settings.maps_url || "https://maps.google.com/?q=Madhuban+Eco+Retreat"],
        review: [name, settings.google_review_url || "-", settings.tripadvisor_review_url || "-"],
      }[step.step_key];
      const preview = `${step.label} sent to ${name} (${rooms}).`;
      const { data: lead } = await db.from("crm_leads").select("id").eq("phone", phone).maybeSingle();
      try {
        const waId = await sendWhatsApp({ phone, leadId: lead?.id ?? null, template: { name: step.template_name, language: step.template_language, bodyParams: params }, origin: "journey", previewText: preview }, db);
        await db.from("crm_journey_log").update({ wa_message_id: waId }).eq("step_key", step.step_key).in("booking_id", ids);
        if (lead) await logActivity(db, lead.id, "whatsapp_out", `Guest message: ${preview}`);
        out.sent++;
      } catch (e) {
        await db.from("crm_journey_log").update({ status: "failed", error: e instanceof Error ? e.message : String(e) }).eq("step_key", step.step_key).in("booking_id", ids);
        out.failed++;
      }
    }
  }
  return out;
}

/** Leads matching a campaign's audience filter (opted-out and phoneless excluded). */
export function audienceQuery(db, audience, { countOnly = false } = {}) {
  let q = db.from("crm_leads").select(countOnly ? "id" : "id, name, phone", countOnly ? { count: "exact", head: true } : undefined)
    .eq("marketing_opt_out", false).not("phone", "is", null);
  if (audience?.interest) q = q.eq("interest", audience.interest);
  if (audience?.source) q = q.eq("source", audience.source);
  if (audience?.stages?.length) q = q.in("stage", audience.stages);
  if (audience?.created_within_days) q = q.gte("created_at", new Date(Date.now() - Number(audience.created_within_days) * 86400000).toISOString());
  return q;
}

/** Bulk WhatsApp: sends scheduled campaigns in batches. */
export async function runCampaigns(db, settings, batchSize = 150) {
  const out = { sent: 0, failed: 0 };
  if (!settings.campaigns_enabled || !settings.whatsapp_enabled || !whatsappConfigured()) return out;
  const { data: due } = await db.from("crm_campaigns").select("*").in("status", ["scheduled", "sending"]).lte("scheduled_at", new Date().toISOString()).order("scheduled_at").limit(3);

  for (const c of due ?? []) {
    if (c.status === "scheduled") {
      const people = [];
      for (let from = 0; from < 20000; from += 1000) {
        const { data } = await audienceQuery(db, c.audience).order("created_at").range(from, from + 999);
        people.push(...(data ?? []));
        if (!data || data.length < 1000) break;
      }
      const rows = people.map((p) => ({ campaign_id: c.id, lead_id: p.id, phone: p.phone }));
      for (let i = 0; i < rows.length; i += 500) {
        await db.from("crm_campaign_recipients").upsert(rows.slice(i, i + 500), { onConflict: "campaign_id,lead_id", ignoreDuplicates: true });
      }
      await db.from("crm_campaigns").update({ status: "sending" }).eq("id", c.id);
    }
    const { data: batch } = await db.from("crm_campaign_recipients").select("lead_id, phone, crm_leads ( name, marketing_opt_out )")
      .eq("campaign_id", c.id).eq("status", "pending").limit(batchSize);
    if (!batch?.length) {
      await db.from("crm_campaigns").update({ status: "done" }).eq("id", c.id);
      continue;
    }
    for (const r of batch) {
      const lead = one(r.crm_leads);
      if (lead?.marketing_opt_out) {
        await db.from("crm_campaign_recipients").update({ status: "skipped", error: "Opted out" }).eq("campaign_id", c.id).eq("lead_id", r.lead_id);
        continue;
      }
      try {
        const waId = await sendWhatsApp({ phone: r.phone, leadId: r.lead_id, template: { name: c.template_name, language: c.template_language, bodyParams: [firstName(lead?.name)] }, origin: "campaign", previewText: `Campaign: ${c.name}` }, db);
        await db.from("crm_campaign_recipients").update({ status: "sent", wa_message_id: waId, sent_at: new Date().toISOString() }).eq("campaign_id", c.id).eq("lead_id", r.lead_id);
        out.sent++;
      } catch (e) {
        await db.from("crm_campaign_recipients").update({ status: "failed", error: e instanceof Error ? e.message : String(e) }).eq("campaign_id", c.id).eq("lead_id", r.lead_id);
        out.failed++;
      }
    }
  }
  return out;
}

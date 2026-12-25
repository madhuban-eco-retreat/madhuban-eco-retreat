import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { BOOKING_NOTIFICATION_EMAILS } from "@/lib/admin/constants";
import { verifyWebhookSignature } from "@/lib/razorpay";
import { sendEmail } from "@/lib/resend";
import { bookingConfirmationGuestEmail } from "@/lib/resend/templates/booking-confirmation-guest";
import { bookingConfirmationAdminEmail } from "@/lib/resend/templates/booking-confirmation-admin";
import { createNotification } from "@/lib/admin/notifications";
import { alertIfOverbooked } from "@/lib/booking/overbooking-alert";
import { sendBookingConfirmationEmails } from "@/lib/booking/send-confirmation";
import { mealPlanFacts } from "@/lib/booking/meal-plan";
// Razorpay sends raw body for signature verification — must read as text.
export async function POST(req) {
    const rawBody = await req.text();
    const signature = req.headers.get("x-razorpay-signature") ?? "";
    if (!verifyWebhookSignature(rawBody, signature)) {
        return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }
    let event;
    try {
        event = JSON.parse(rawBody);
    }
    catch {
        return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }
    // Only handle captured events as backup confirmation signal
    if (event.event !== "payment.captured") {
        return NextResponse.json({ received: true });
    }
    const paymentEntity = event.payload?.payment?.entity;
    const orderId = typeof paymentEntity?.order_id === "string" ? paymentEntity.order_id : null;
    const paymentId = typeof paymentEntity?.id === "string" ? paymentEntity.id : null;
    if (!orderId || !paymentId) {
        return NextResponse.json({ received: true });
    }
    const supabase = createAdminClient();
    // Find the payment rows by order id. A multi-room checkout writes one row per
    // booking against a single order.
    const { data: paymentRows, error: paymentError } = await supabase
        .from("payments")
        .select("id, booking_id, status")
        .eq("razorpay_order_id", orderId);
    if (paymentError) {
        // A non-2xx makes Razorpay retry, rather than losing a paid booking.
        console.error("[webhook] payment lookup:", paymentError);
        return NextResponse.json({ error: "Lookup failed" }, { status: 500 });
    }
    if (paymentRows.length > 1) {
        await confirmGroup(supabase, paymentRows, { orderId, paymentId });
        return NextResponse.json({ received: true });
    }
    const paymentRow = paymentRows[0];
    if (!paymentRow) {
        return NextResponse.json({ received: true });
    }
    // Idempotency: skip if already captured
    if (paymentRow.status === "captured") {
        return NextResponse.json({ received: true });
    }
    const bookingId = paymentRow.booking_id;
    const { data: booking } = await supabase
        .from("bookings")
        .select(`
      id, booking_ref, status, total_amount, base_amount, gst_amount,
      discount_amount, coupon_code,
      checkin, checkout, num_adults, num_children, source, special_requests, internal_notes,
      guests!guest_id ( name, email, mobile ),
      rooms!room_id ( name, slug )
    `)
        .eq("id", bookingId)
        .single();
    if (!booking || booking.status === "CONFIRMED") {
        return NextResponse.json({ received: true });
    }
    await supabase
        .from("bookings")
        .update({ status: "CONFIRMED", payment_status: "partial" })
        .eq("id", bookingId);
    await supabase
        .from("payments")
        .update({
        razorpay_payment_id: paymentId,
        status: "captured",
        captured_at: new Date().toISOString(),
    })
        .eq("id", paymentRow.id);
    await supabase.from("audit_log").insert({
        admin_user_id: "system",
        actor_email: "system",
        action: "payment_confirmed_via_webhook",
        entity_type: "booking",
        entity_id: bookingId,
        details: { orderId, paymentId },
    });
    await alertIfOverbooked(supabase, [bookingId]);
    const guest = Array.isArray(booking.guests) ? booking.guests[0] : booking.guests;
    const room = Array.isArray(booking.rooms) ? booking.rooms[0] : booking.rooms;
    if (guest && room) {
        const totalAmount = Number(booking.total_amount);
        const nights = Math.round((new Date(booking.checkout).getTime() - new Date(booking.checkin).getTime()) / 86400000);
        // Amounts come off the row rather than being recalculated, so the email
        // states what was actually charged. Without these the webhook path — the
        // fallback when the browser never returns from Razorpay — sent a
        // confirmation carrying no tax breakdown at all.
        const baseAmount = booking.base_amount != null ? Number(booking.base_amount) : null;
        const gstAmount = booking.gst_amount != null ? Number(booking.gst_amount) : null;
        const confirmationData = {
            bookingRef: booking.booking_ref,
            guestName: guest.name,
            roomName: room.name,
            checkIn: booking.checkin,
            checkOut: booking.checkout,
            nights,
            adults: booking.num_adults,
            children: booking.num_children,
            baseAmount,
            gstAmount,
            gstRate: baseAmount && gstAmount != null && baseAmount > 0
                ? Math.round((gstAmount / baseAmount) * 100)
                : null,
            totalAmount,
            specialRequests: booking.special_requests,
                ...mealPlanFacts(booking),
        };
        try {
            await sendEmail({ to: guest.email, ...bookingConfirmationGuestEmail(confirmationData) });
        }
        catch (err) {
            console.error("[webhook] guest email:", err);
        }
        try {
            await sendEmail({
                to: BOOKING_NOTIFICATION_EMAILS,
                ...bookingConfirmationAdminEmail({
                    ...confirmationData,
                    bookingId,
                    discountAmount: booking.discount_amount != null ? Number(booking.discount_amount) : null,
                    couponCode: booking.coupon_code ?? null,
                    guestEmail: guest.email,
                    guestMobile: guest.mobile ?? "",
                    source: booking.source,
                    paidAmount: totalAmount,
                }),
            });
        }
        catch (err) {
            console.error("[webhook] admin email:", err);
        }
        try {
            await createNotification({
                type: "payment_received",
                title: `Payment received — ${booking.booking_ref}`,
                body: `${guest.name} · ${room.name} · ₹${totalAmount.toLocaleString("en-IN")}`,
                linkUrl: `/admin/bookings/${bookingId}`,
            });
        }
        catch (err) {
            console.error("[webhook] notification:", err);
        }
    }
    return NextResponse.json({ received: true });
}

/** Confirms every booking of a multi-room order the browser never came back for. */
async function confirmGroup(supabase, paymentRows, { orderId, paymentId }) {
    const confirmed = [];
    for (const row of paymentRows) {
        if (row.status === "captured")
            continue;
        // Conditional, so if the browser's own verification is running at the same
        // moment only one of the two confirms the booking and sends its emails.
        const { data: updated } = await supabase
            .from("bookings")
            .update({ status: "CONFIRMED", payment_status: "partial" })
            .eq("id", row.booking_id)
            .neq("status", "CONFIRMED")
            .select("id");
        if (!updated?.length)
            continue;
        await supabase
            .from("payments")
            .update({
            razorpay_payment_id: paymentId,
            status: "captured",
            captured_at: new Date().toISOString(),
        })
            .eq("id", row.id);
        await supabase.from("audit_log").insert({
            admin_user_id: "system",
            actor_email: "system",
            action: "payment_confirmed_via_webhook",
            entity_type: "booking",
            entity_id: row.booking_id,
            details: { orderId, paymentId, group: paymentRows.map((r) => r.booking_id) },
        });
        confirmed.push(row.booking_id);
    }
    await alertIfOverbooked(supabase, confirmed);
    for (const id of confirmed)
        await sendBookingConfirmationEmails(id);
}

import { NextResponse } from "next/server";
import { createBookingSchema } from "@/lib/booking/schemas";
import { checkAvailability } from "@/lib/booking/availability";
import { calculatePricing } from "@/lib/booking/pricing";
import { generateBookingReference } from "@/lib/booking/reference";
import { createAdminClient } from "@/lib/supabase/admin";
import { validatePhone } from "@/lib/validation/phone";
import { createNotification } from "@/lib/admin/notifications";
import { mealPlanNote, joinInternalNotes, isMissingMealPlanColumn } from "@/lib/booking/meal-plan";
export async function POST(req) {
    let body;
    try {
        body = await req.json();
    }
    catch {
        return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }
    const parsed = createBookingSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
    }
    const { roomSlug, checkIn, checkOut, adults, children, infants, guestName, guestEmail, guestPhone, specialRequests, couponCode, mealPlan, units, } = parsed.data;
    try {
        // Calculate pricing (also validates room exists)
        const pricing = await calculatePricing({
            roomSlug,
            checkIn,
            checkOut,
            adults,
            children,
            infants,
            couponCode,
            mealPlan,
        });
        // Re-check availability at point of booking, for every unit of this room
        // type in the order: the rows created before this one are still unpaid,
        // so they do not show up as taken.
        const availability = await checkAvailability({
            roomId: pricing.roomId,
            checkIn,
            checkOut,
            unitsRequested: units,
        });
        if (!availability.available) {
            return NextResponse.json({ error: availability.reason }, { status: 409 });
        }
        const bookingRef = await generateBookingReference();
        const supabase = createAdminClient();
        // Find existing guest by email or insert new one.
        // guests table: name, mobile (not phone), email
        const { data: existingGuest } = await supabase
            .from("guests")
            .select("id")
            .eq("email", guestEmail.trim().toLowerCase())
            .maybeSingle();
        let guestId;
        if (existingGuest) {
            guestId = existingGuest.id;
        }
        else {
            const { data: newGuest, error: guestError } = await supabase
                .from("guests")
                .insert({
                name: guestName.trim(),
                email: guestEmail.trim().toLowerCase(),
                mobile: validatePhone(guestPhone).normalized,
            })
                .select("id")
                .single();
            if (guestError || !newGuest) {
                console.error("[booking/create] guest insert:", guestError);
                return NextResponse.json({ error: "Failed to create booking" }, { status: 500 });
            }
            guestId = newGuest.id;
        }
        // Insert booking using actual column names.
        // Not stored: nights (checkout - checkin), price_per_night (base_amount / nights),
        // gst_rate (on rooms), advance_amount / balance_due (derived as total * 0.5),
        // razorpay_* (on payments table).
        const bookingRow = {
            booking_ref: bookingRef,
            room_id: pricing.roomId,
            guest_id: guestId,
            checkin: checkIn,
            checkout: checkOut,
            num_adults: adults,
            num_children: children,
            base_amount: pricing.subtotalBeforeGst,
            gst_amount: pricing.gstAmount,
            // Every reduction, not just the coupon: base_amount is already net of
            // the multi-night discount, so storing the coupon alone would leave a
            // booking whose stored figures do not reconcile.
            discount_amount: pricing.totalDiscount,
            coupon_code: pricing.couponCode ?? null,
            total_amount: pricing.totalAmount,
            special_requests: specialRequests ?? null,
            // bookings has no infants column and they carry no charge, so the
            // headcount is recorded as a staff note — housekeeping still needs
            // to know a cot is coming. The meal plan rides in the same note as
            // well as its own column: the column ships in a SQL migration, and
            // the note is what keeps the plan readable until that has run.
            internal_notes: joinInternalNotes(infants > 0 ? `Infants (under 5, no charge): ${infants}` : null, mealPlanNote(pricing.mealPlan)),
            meal_plan: pricing.mealPlan,
            status: "PENDING_PAYMENT",
            payment_status: "pending",
            source: "website",
        };
        let { data: booking, error } = await supabase
            .from("bookings")
            .insert(bookingRow)
            .select("id, booking_ref")
            .single();
        // A deploy can land before the meal_plan migration has run. Retry without
        // the column rather than failing a paying guest; the note above still
        // records the plan.
        if (error && isMissingMealPlanColumn(error)) {
            const { meal_plan: _omitted, ...legacyRow } = bookingRow;
            ({ data: booking, error } = await supabase
                .from("bookings")
                .insert(legacyRow)
                .select("id, booking_ref")
                .single());
        }
        if (error) {
            console.error("[booking/create]", error);
            return NextResponse.json({ error: "Failed to create booking" }, { status: 500 });
        }
        // Notification — non-fatal
        try {
            await createNotification({
                type: "booking_created",
                title: `New booking — ${booking.booking_ref}`,
                body: `${guestName.trim()} · ${pricing.roomName} · ₹${pricing.totalAmount.toLocaleString("en-IN")}`,
                linkUrl: `/admin/bookings/${booking.id}`,
            });
        }
        catch (err) {
            console.error("[booking/create] notification failed:", err);
        }
        // Increment coupon used_count if applied
        if (pricing.couponCode) {
            const { data: couponRow } = await supabase
                .from("coupons")
                .select("id, used_count")
                .eq("code", pricing.couponCode)
                .single();
            if (couponRow) {
                await supabase
                    .from("coupons")
                    .update({ used_count: (couponRow.used_count ?? 0) + 1 })
                    .eq("id", couponRow.id);
            }
        }
        return NextResponse.json({
            bookingId: booking.id,
            referenceNumber: booking.booking_ref,
        });
    }
    catch (err) {
        const message = err instanceof Error ? err.message : "Failed to create booking";
        console.error("[booking/create]", err);
        return NextResponse.json({ error: message }, { status: 500 });
    }
}

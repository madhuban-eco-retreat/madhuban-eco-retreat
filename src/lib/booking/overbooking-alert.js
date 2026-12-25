import "server-only";
import { createNotification } from "@/lib/admin/notifications";
import { OCCUPYING_STATUSES, fetchOverlappingBlocks } from "@/lib/booking/inventory";
import { overbookedNight } from "@/lib/booking/overbooking";

/**
 * Tells staff when a payment has just confirmed a booking that no longer fits.
 *
 * An unpaid booking holds nothing, so while a guest is on the payment screen the
 * last unit can be blocked or sold to someone else. By the time Razorpay reports
 * the payment the money has been taken, so the booking is still confirmed — but
 * somebody has to move or refund a guest, and should hear it now rather than at
 * check-in.
 *
 * Call after the bookings are CONFIRMED. Never throws: a failed check must not
 * turn a successful payment into an error.
 */
export async function alertIfOverbooked(supabase, bookingIds) {
    try {
        const { data: bookings, error } = await supabase
            .from("bookings")
            .select("id, booking_ref, room_id, checkin, checkout, rooms!room_id ( name, inventory_count )")
            .in("id", bookingIds);
        if (error)
            throw new Error(error.message);
        for (const booking of bookings ?? []) {
            const room = Array.isArray(booking.rooms) ? booking.rooms[0] : booking.rooms;
            const [occupying, blocks] = await Promise.all([
                supabase
                    .from("bookings")
                    .select("room_id, checkin, checkout")
                    .eq("room_id", booking.room_id)
                    .in("status", OCCUPYING_STATUSES)
                    .lt("checkin", booking.checkout)
                    .gt("checkout", booking.checkin),
                fetchOverlappingBlocks(supabase, {
                    from: booking.checkin,
                    to: booking.checkout,
                    roomId: booking.room_id,
                }),
            ]);
            if (occupying.error)
                throw new Error(occupying.error.message);
            const clash = overbookedNight({
                booking,
                inventoryCount: room?.inventory_count,
                occupying: occupying.data ?? [],
                blocks,
            });
            if (!clash)
                continue;
            await createNotification({
                type: "payment_received",
                title: `Overbooked — ${booking.booking_ref} was paid but the room is full`,
                body: `${room?.name ?? "Room"} on ${clash.night}: ${clash.booked} booked and ${clash.blocked} blocked, but only ${clash.inventory} in total. Please move or refund a guest.`,
                linkUrl: `/admin/bookings/${booking.id}`,
            });
        }
    }
    catch (err) {
        console.error("[overbooking-alert]", err);
    }
}

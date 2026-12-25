import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import {
    OCCUPYING_STATUSES,
    fetchOverlappingBlocks,
    minAvailableUnits,
} from "@/lib/booking/inventory";
// Two date ranges [A,B) and [C,D) overlap when A < D AND B > C.
import { otherUnitsOfSameRoom } from "@/lib/booking/cart-units.mjs";
/**
 * Whether a room type can take `unitsRequested` more units over [checkIn, checkOut).
 *
 * This used to answer yes/no off the first overlapping row it found, which made
 * one booking of a Safari Tent close the second tent and one maintenance block
 * on a Glamping Tent close the other three. It now counts: inventory minus
 * bookings minus blocked units.
 *
 * The count is taken per night and the tightest night wins. Counting the whole
 * range at once would read three consecutive one-night bookings as three units
 * gone, when they are one unit turning over and a four-tent type still has three
 * free every night — which would refuse perfectly bookable stays.
 *
 * `alsoTaken` lists further stays ({ checkin, checkout }) to count as occupied:
 * the other rooms in the same order, whose unpaid rows hold nothing in the
 * database.
 *
 * Returns availableUnits/totalUnits alongside the verdict so callers can show
 * "2 of 4 left" rather than a bare "unavailable".
 */
export async function checkAvailability({ roomId, checkIn, checkOut, unitsRequested = 1, alsoTaken = [], }) {
    const supabase = createAdminClient();
    const { data: room, error: roomError } = await supabase
        .from("rooms")
        .select("id, inventory_count")
        .eq("id", roomId)
        .single();
    if (roomError || !room) {
        return {
            available: false,
            availableUnits: 0,
            totalUnits: 0,
            reason: "Room not found.",
        };
    }
    const totalUnits = Math.max(room.inventory_count ?? 1, 1);
    // Each overlapping booking holds one unit, but only on the nights it actually
    // covers, so the dates come back with it rather than just a row count.
    const { data: bookings, error: bookingError } = await supabase
        .from("bookings")
        .select("checkin, checkout")
        .eq("room_id", roomId)
        .in("status", OCCUPYING_STATUSES)
        .lt("checkin", checkOut)
        .gt("checkout", checkIn);
    if (bookingError)
        throw new Error(bookingError.message);
    const blocks = await fetchOverlappingBlocks(supabase, {
        from: checkIn,
        to: checkOut,
        roomId,
    });
    const remaining = minAvailableUnits({
        inventoryCount: totalUnits,
        checkIn,
        checkOut,
        bookings: [...(bookings ?? []), ...alsoTaken],
        blocks,
        roomId,
    });
    if (remaining >= unitsRequested) {
        return { available: true, availableUnits: remaining, totalUnits };
    }
    // Some units are free, just not enough: say how many, so the guest can
    // reduce the number of rooms instead of giving up on the dates.
    if (remaining > 0) {
        return {
            available: false,
            availableUnits: remaining,
            totalUnits,
            reason: `Only ${remaining} room${remaining === 1 ? " is" : "s are"} left of this type for these dates. Please reduce the number of rooms or choose different dates.`,
        };
    }
    // A guest cannot act on "blocked" versus "booked" any differently, but the
    // wording still steers them: sold out invites different dates, held-back
    // inventory invites a phone call.
    const soldOut = (bookings?.length ?? 0) > 0 && blocks.length === 0;
    return {
        available: false,
        availableUnits: remaining,
        totalUnits,
        reason: soldOut
            ? "These dates are already booked. Please choose different dates."
            : "These dates are not available. Please contact us to check alternatives.",
    };
}

/**
 * Whether every booking in one order still fits, counted together.
 *
 * `bookings` are rows with room_id, checkin and checkout that are about to be
 * paid for. Checking each alone would let two of them claim the same last unit.
 */
export async function checkOrderAvailability(bookings) {
    const results = await Promise.all(bookings.map((b, i) => checkAvailability({
        roomId: b.room_id,
        checkIn: b.checkin,
        checkOut: b.checkout,
        alsoTaken: otherUnitsOfSameRoom(bookings, i),
    })));
    return { available: results.every((r) => r.available) };
}

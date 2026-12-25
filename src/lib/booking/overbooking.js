// Pure arithmetic — no server-only, so it can be tested directly.
import { availableUnits, eachNight, totalBlockedUnits } from "./block-units.js";

/**
 * First night on which a room type has more units sold and blocked than it owns,
 * looking only at the nights `booking` covers. Null when it fits.
 *
 * `occupying` is every booking holding a unit on those dates, `booking` included.
 */
export function overbookedNight({ booking, inventoryCount, occupying, blocks }) {
    const inventory = Math.max(inventoryCount ?? 1, 1);
    for (const night of eachNight(booking.checkin, booking.checkout)) {
        const booked = occupying.filter((b) => b.room_id === booking.room_id && b.checkin <= night && night < b.checkout).length;
        const nightBlocks = blocks.filter((b) => b.date_from <= night && night < b.date_to);
        const blocked = totalBlockedUnits(nightBlocks, booking.room_id, inventory);
        if (booked > availableUnits({ inventoryCount: inventory, bookedUnits: 0, blockedUnits: blocked }))
            return { night, booked, blocked, inventory };
    }
    return null;
}

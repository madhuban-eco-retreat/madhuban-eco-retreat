// Pure cart arithmetic, shared by the checkout form and the booking API.

/**
 * Units of one room type across every line of the checkout form.
 *
 * "Add another room" can put the same type on several lines, so a line's own
 * quantity understates what the guest is asking for.
 */
export function unitsOfRoomInCart(lines, roomSlug) {
    return lines
        .filter((l) => l.roomSlug === roomSlug)
        .reduce((sum, l) => sum + l.quantity, 0);
}

/** The other bookings in an order that are for the same room type as `bookings[index]`. */
export function otherUnitsOfSameRoom(bookings, index) {
    return bookings
        .filter((b, i) => i !== index && b.room_id === bookings[index].room_id)
        .map(({ checkin, checkout }) => ({ checkin, checkout }));
}

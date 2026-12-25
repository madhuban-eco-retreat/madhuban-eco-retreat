import { test } from "node:test";
import assert from "node:assert/strict";
import { otherUnitsOfSameRoom, unitsOfRoomInCart } from "./cart-units.mjs";
import { minAvailableUnits } from "./block-units.js";

const NIGHT = { checkin: "2027-01-10", checkout: "2027-01-11" };
const tent = { room_id: "glamping", ...NIGHT };

/** Mirrors checkOrderAvailability, with the database rows passed in. */
function fits(order, blocks, inventoryCount = 4) {
    return order.every((b, i) => minAvailableUnits({
        inventoryCount,
        checkIn: b.checkin,
        checkOut: b.checkout,
        bookings: otherUnitsOfSameRoom(order, i),
        blocks,
        roomId: b.room_id,
    }) >= 1);
}
const block = (units) => [{ room_id: "glamping", date_from: "2027-01-10", date_to: "2027-01-11", units_blocked: units }];

test("two lines of the same type are added together", () => {
    const lines = [
        { roomSlug: "glamping-tents", quantity: 1 },
        { roomSlug: "safari-tent", quantity: 2 },
        { roomSlug: "glamping-tents", quantity: 1 },
    ];
    assert.equal(unitsOfRoomInCart(lines, "glamping-tents"), 2);
    assert.equal(unitsOfRoomInCart(lines, "safari-tent"), 2);
});

test("two tents are refused when three of four are blocked", () => {
    assert.equal(fits([tent], block(3)), true);
    assert.equal(fits([tent, tent], block(3)), false);
});

test("two tents are accepted when two are free", () => {
    assert.equal(fits([tent, tent], block(2)), true);
});

test("other room types and back-to-back nights do not count against each other", () => {
    assert.equal(fits([tent, { ...tent, room_id: "safari" }], block(3)), true);
    const nextNight = { room_id: "glamping", checkin: "2027-01-11", checkout: "2027-01-12" };
    assert.equal(fits([tent, nextNight], block(3)), true);
});

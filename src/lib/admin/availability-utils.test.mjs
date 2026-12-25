import test from "node:test";
import assert from "node:assert/strict";
import { computeCellState } from "./availability-utils.js";
import { overbookedNight } from "../booking/overbooking.js";

const villa = { id: "villa", inventory_count: 1 };
const tents = { id: "tents", inventory_count: 4 };
const stay = (room_id, status, source, checkin = "2026-12-30", checkout = "2027-01-01") =>
  ({ room_id, status, source, checkin, checkout });
const block = (room_id, units_blocked, date_from = "2026-12-30", date_to = "2027-01-01") =>
  ({ room_id, units_blocked, date_from, date_to });

test("an abandoned website booking leaves the day free to block", () => {
  const cell = computeCellState(villa, "2026-12-30", [stay("villa", "PENDING_PAYMENT", "website")], []);
  assert.equal(cell.state, "available");
  assert.equal(cell.available, 1);
  assert.equal(cell.unpaid, 1);
  assert.equal(cell.bookings.length, 1); // still listed for staff
});

test("paid, checked-in and staff-entered unpaid bookings still hold a unit", () => {
  for (const [status, source] of [["CONFIRMED", "website"], ["CHECKED_IN", "website"], ["PENDING_PAYMENT", "phone"]]) {
    const cell = computeCellState(villa, "2026-12-31", [stay("villa", status, source)], []);
    assert.equal(cell.state, "fully-booked", `${status}/${source}`);
  }
});

test("unpaid bookings do not add to paid ones or blocks", () => {
  const cell = computeCellState(tents, "2026-12-31", [
    stay("tents", "CONFIRMED", "website"),
    stay("tents", "PENDING_PAYMENT", "website"),
    stay("tents", "PENDING_PAYMENT", "website"),
  ], [block("tents", 2)]);
  assert.deepEqual([cell.occupied, cell.blocked, cell.available, cell.unpaid], [1, 2, 1, 2]);
});

test("a late payment on a blocked room is reported", () => {
  const paid = stay("villa", "CONFIRMED", "website");
  assert.deepEqual(
    overbookedNight({ booking: paid, inventoryCount: 1, occupying: [paid], blocks: [block("villa", 1, "2026-12-31", "2027-01-01")] }),
    { night: "2026-12-31", booked: 1, blocked: 1, inventory: 1 },
  );
});

test("two paid tents when three of four are blocked are reported", () => {
  const paid = stay("tents", "CONFIRMED", "website");
  assert.ok(overbookedNight({ booking: paid, inventoryCount: 4, occupying: [paid, paid], blocks: [block("tents", 3)] }));
});

test("a booking that fits, or only turns over on the same day, is not reported", () => {
  const paid = stay("villa", "CONFIRMED", "website");
  const next = stay("villa", "CONFIRMED", "website", "2027-01-01", "2027-01-02");
  assert.equal(overbookedNight({ booking: paid, inventoryCount: 1, occupying: [paid, next], blocks: [] }), null);
  assert.equal(overbookedNight({ booking: paid, inventoryCount: 4, occupying: [paid], blocks: [] }), null);
});

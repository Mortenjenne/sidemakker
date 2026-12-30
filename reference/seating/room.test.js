import test from "node:test";
import assert from "node:assert/strict";
import { overlaps, insideRoom, nearestFree, FOOTPRINT } from "./room.js";

const room = { width: 800, depth: 800 };
const t = (x, z, angle = 0) => ({ x, z, angle });

test("tables on top of each other overlap", () => {
  assert.equal(overlaps(t(200, 200), t(230, 220)), true);
});

test("tables that only touch do not overlap", () => {
  assert.equal(overlaps(t(200, 200), t(200 + FOOTPRINT.width, 200)), false);
});

test("turned tables are measured by their real shape", () => {
  assert.equal(overlaps(t(200, 200), t(312, 200)), true);
  assert.equal(overlaps(t(200, 200, 90), t(312, 200, 90)), false);
});

test("a table through the wall is not inside the room", () => {
  assert.equal(insideRoom(t(400, 400), room), true);
  assert.equal(insideRoom(t(30, 400), room), false);
});

test("a free spot is kept, rounded to 5 cm", () => {
  assert.deepEqual(nearestFree(t(402, 398), [], room), t(400, 400));
});

test("a blocked table goes to a free spot nearby", () => {
  const other = t(400, 400);
  const spot = nearestFree(t(410, 420), [other], room);
  assert.equal(overlaps(spot, other), false);
  assert.equal(insideRoom(spot, room), true);
  assert.ok(Math.hypot(spot.x - 410, spot.z - 420) < 130);
});

test("a table dropped outside comes back inside", () => {
  assert.equal(insideRoom(nearestFree(t(-300, 1200, 45), [], room), room), true);
});

test("gives up when there is no room at all", () => {
  assert.equal(nearestFree(t(50, 50), [], { width: 90, depth: 90 }), null);
});

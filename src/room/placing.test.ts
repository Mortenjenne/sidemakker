import { expect, test } from "vitest";
import { insideRoom, nearestFree, overlaps } from "./placing";
import { FOOTPRINT } from "./room";

const room = { width: 800, depth: 800 };
const at = (x: number, y: number, angle = 0) => ({ x, y, angle });

test("tables on top of each other overlap", () => {
  expect(overlaps(at(200, 200), at(230, 220))).toBe(true);
});

test("tables that only touch do not overlap", () => {
  expect(overlaps(at(200, 200), at(200 + FOOTPRINT.width, 200))).toBe(false);
});

test("turned tables are measured by their real shape", () => {
  expect(overlaps(at(200, 200), at(312, 200))).toBe(true);
  expect(overlaps(at(200, 200, 90), at(312, 200, 90))).toBe(false);
});

test("a table through the wall is not inside the room", () => {
  expect(insideRoom(at(400, 400), room)).toBe(true);
  expect(insideRoom(at(30, 400), room)).toBe(false);
});

test("a free spot is kept, rounded to 5 cm", () => {
  expect(nearestFree(at(402, 398), [], room)).toEqual(at(400, 400));
});

test("a blocked table goes to a free spot nearby", () => {
  const other = at(400, 400);
  const spot = nearestFree(at(410, 420), [other], room)!;
  expect(overlaps(spot, other)).toBe(false);
  expect(insideRoom(spot, room)).toBe(true);
  expect(Math.hypot(spot.x - 410, spot.y - 420)).toBeLessThan(130);
});

test("a table dropped outside comes back inside", () => {
  expect(insideRoom(nearestFree(at(-300, 1200, 45), [], room)!, room)).toBe(true);
});

test("gives up when there is no room at all", () => {
  expect(nearestFree(at(50, 50), [], { width: 90, depth: 90 })).toBe(null);
});
import { spotForNewTable } from "./placing";

test("a new table uses the closest half-centimetre position, even in a gap exactly one table wide", () => {
  const narrow = { width: 361, depth: 105 };
  const others = [
    { x: 60, y: 52.5, angle: 0 },
    { x: 300, y: 52.5, angle: 0 },
  ];
  expect(spotForNewTable(narrow, others)).toEqual({ x: 180, y: 52.5 });
  expect(spotForNewTable(narrow, others.with(1, { x: 299.5, y: 52.5, angle: 0 }))).toBeNull();
});

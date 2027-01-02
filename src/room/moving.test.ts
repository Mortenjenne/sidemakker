import { expect, test } from "vitest";
import {
  dropSpot,
  type Direction,
  heldSpot,
  isSameRoom,
  moveTable,
  stepSpot,
  tablesBeside,
  tablesInLine,
} from "./moving";
import { insideRoom, nearestFree, overlaps } from "./placing";
import type { Spot } from "./room";

const room = { width: 800, depth: 800 };
const start: Spot[] = [118, 312, 506, 700].flatMap((y) => [135, 400, 665].map((x) => ({ x, y })));

test("a table is moved to a free spot, and the others stay", () => {
  const moved = moveTable(start, 1, { x: 265, y: 215 }, room)!;
  expect(moved[0]).toEqual({ x: 265, y: 215 });
  expect(moved.slice(1)).toEqual(start.slice(1));
});

test("a table can't be put on another one, through a wall, or be one that isn't there", () => {
  expect(moveTable(start, 1, { x: 390, y: 118 }, room)).toBe(null);
  expect(moveTable(start, 1, { x: 30, y: 118 }, room)).toBe(null);
  expect(moveTable(start, 13, { x: 265, y: 215 }, room)).toBe(null);
  expect(moveTable(start, 0, { x: 265, y: 215 }, room)).toBe(null);
});

test("what else is known about a table stays with it", () => {
  const known = [{ x: 200, y: 200, note: "by the window" }];
  expect(moveTable(known, 1, { x: 300, y: 300 }, room)).toEqual([
    { x: 300, y: 300, note: "by the window" },
  ]);
});

test("a table that is dropped on another lands beside it", () => {
  const spot = dropSpot(start, 1, { x: 400, y: 320 }, room)!;
  expect(moveTable(start, 1, spot, room)).not.toBe(null);
  expect(Math.hypot(spot.x - 400, spot.y - 320)).toBeLessThan(140);
});

test("a table that is dropped close to another stands right against it, and in line", () => {
  const two = [
    { x: 600, y: 600 },
    { x: 303, y: 307 },
  ];
  // Beside it on both sides, behind it and in front of it.
  expect(dropSpot(two, 1, { x: 431, y: 320 }, room)).toEqual({ x: 423, y: 307 });
  expect(dropSpot(two, 1, { x: 175, y: 295 }, room)).toEqual({ x: 183, y: 307 });
  expect(dropSpot(two, 1, { x: 310, y: 420 }, room)).toEqual({ x: 303, y: 412 });
  expect(dropSpot(two, 1, { x: 290, y: 194 }, room)).toEqual({ x: 303, y: 202 });
  // On top of it, mostly to the right.
  expect(dropSpot(two, 1, { x: 360, y: 315 }, room)).toEqual({ x: 423, y: 307 });
});

test("a little space between two tables stays as it is, and the table only comes in line", () => {
  const two = [
    { x: 600, y: 600 },
    { x: 303, y: 307 },
  ];
  // 12 and 30 cm beside it, and 15 cm behind it.
  expect(dropSpot(two, 1, { x: 435, y: 312 }, room)).toEqual({ x: 435, y: 307 });
  expect(dropSpot(two, 1, { x: 153, y: 300 }, room)).toEqual({ x: 153, y: 307 });
  expect(dropSpot(two, 1, { x: 309, y: 427 }, room)).toEqual({ x: 303, y: 427 });
  expect(tablesInLine(two, 1, { x: 435, y: 307 })).toEqual([2]);
  expect(tablesInLine(two, 1, { x: 423, y: 307 })).toEqual([]);
  expect(tablesInLine(two, 1, { x: 435, y: 312 })).toEqual([]);
});

test("further away it stays where it is dropped, and it never snaps to a spot that is taken", () => {
  const two = [
    { x: 600, y: 600 },
    { x: 303, y: 307 },
  ];
  expect(dropSpot(two, 1, { x: 470, y: 325 }, room)).toEqual({ x: 470, y: 325 });
  expect(dropSpot(two, 1, { x: 560, y: 305 }, room)).toEqual({ x: 560, y: 305 });
  const three = [...two, { x: 423, y: 307 }];
  const spot = dropSpot(three, 1, { x: 400, y: 310 }, room)!;
  expect(moveTable(three, 1, spot, room)).not.toBe(null);
});

test("tables stand together when they touch and are in line, and not when they only are close", () => {
  const tables = [
    { x: 303, y: 307 },
    { x: 423, y: 307 },
    { x: 303, y: 412 },
    { x: 183, y: 308 },
    { x: 600, y: 600 },
  ];
  expect(tablesBeside(tables, 1, tables[0]!)).toEqual([2, 3]);
  expect(tablesBeside(tables, 5, tables[4]!)).toEqual([]);
  expect(tablesBeside(tables, 5, { x: 423, y: 412 })).toEqual([2, 3]);
});

test("a table in the air is pulled into place close to another, and follows the hand everywhere else", () => {
  const two = [
    { x: 600, y: 600 },
    { x: 303, y: 307 },
  ];
  expect(heldSpot(two, 1, { x: 431, y: 320 }, { x: 423, y: 307 })).toEqual({ x: 423, y: 307 });
  expect(heldSpot(two, 1, { x: 450, y: 312 }, { x: 450, y: 307 })).toEqual({ x: 450, y: 307 });
  // Pulled away, on top of the other one, or near nothing.
  expect(heldSpot(two, 1, { x: 470, y: 325 }, { x: 470, y: 325 })).toBe(null);
  expect(heldSpot(two, 1, { x: 360, y: 315 }, { x: 423, y: 307 })).toBe(null);
  expect(heldSpot(two, 1, { x: 55, y: 600 }, { x: 60, y: 600 })).toBe(null);
  expect(heldSpot(two, 1, { x: 400, y: 400 }, null)).toBe(null);
});

test("dropped far outside the room, it still lands at the free spot that is nearest", () => {
  for (const at of [
    { x: 1000, y: 210 },
    { x: -500, y: 620 },
    { x: 400, y: 1500 },
  ]) {
    const others = start.slice(1).map((spot) => ({ ...spot, angle: 0 }));
    const nearest = nearestFree({ ...at, angle: 0 }, others, room)!;
    const spot = dropSpot(start, 1, at, room)!;
    expect(Math.hypot(spot.x - nearest.x, spot.y - nearest.y)).toBeLessThanOrEqual(25);
  }
});

test("without a free spot there is nowhere to drop it", () => {
  expect(dropSpot([{ x: 50, y: 50 }], 1, { x: 40, y: 40 }, { width: 100, depth: 100 })).toBe(null);
});

test("an arrow moves a table 10 cm", () => {
  expect(stepSpot(start, 1, "right", room)).toEqual({ x: 145, y: 118 });
  expect(stepSpot(start, 1, "left", room)).toEqual({ x: 125, y: 118 });
  expect(stepSpot(start, 1, "down", room)).toEqual({ x: 135, y: 128 });
  expect(stepSpot(start, 1, "up", room)).toEqual({ x: 135, y: 108 });
});

test("it stops right at a wall or another table, with a shorter last step", () => {
  const close = [
    { x: 66, y: 200 },
    { x: 189, y: 200 },
  ];
  expect(stepSpot(close, 1, "left", room)).toEqual({ x: 60, y: 200 });
  expect(stepSpot(close, 1, "right", room)).toEqual({ x: 69, y: 200 });
  const there = [
    { x: 60, y: 200 },
    { x: 180, y: 200 },
  ];
  expect(stepSpot(there, 1, "left", room)).toBe(null);
  expect(stepSpot(there, 1, "right", room)).toBe(null);
});

test("a room is the same again when a table is moved back", () => {
  const moved = moveTable(start, 1, { x: 265, y: 215 }, room)!;
  expect(isSameRoom(start, moved)).toBe(false);
  expect(isSameRoom(start, moveTable(moved, 1, start[0]!, room)!)).toBe(true);
  expect(isSameRoom(start, start.slice(1))).toBe(false);
});

test("thousands of drops and arrows never make tables overlap or leave the room", () => {
  // Chance that is the same every time, so a mistake can be found again.
  let seed = 33;
  const chance = (below: number) => {
    seed = (seed * 48_271) % 2_147_483_647;
    return seed % below;
  };
  const directions: Direction[] = ["left", "right", "up", "down"];
  let tables: readonly Spot[] = start;
  let steps = 0;
  for (let i = 0; i < 3000; i++) {
    const table = 1 + chance(12);
    const spot =
      i % 3 === 0
        ? dropSpot(tables, table, { x: chance(1200) - 200, y: chance(1200) - 200 }, room)
        : stepSpot(tables, table, directions[chance(4)]!, room);
    if (!spot) continue;
    steps++;
    tables = moveTable(tables, table, spot, room)!;
    const placed = tables.map((each) => ({ ...each, angle: 0 }));
    expect(placed.every((each) => insideRoom(each, room))).toBe(true);
    const moved = placed[table - 1]!;
    expect(placed.some((other) => other !== moved && overlaps(moved, other))).toBe(false);
  }
  expect(steps).toBeGreaterThan(1500);
});

test("a move keeps the angle, and a turn changes it", () => {
  const tables = [{ x: 300, y: 300, angle: 90 }];
  expect(moveTable(tables, 1, { x: 310, y: 300 }, room)).toEqual([{ x: 310, y: 300, angle: 90 }]);
  expect(moveTable(tables, 1, { x: 300, y: 300, angle: 135 }, room)).toEqual([
    { x: 300, y: 300, angle: 135 },
  ]);
  // Facing the board again it has no angle, like one that was never turned.
  expect(moveTable(tables, 1, { x: 300, y: 300, angle: 0 }, room)![0]).toStrictEqual({
    x: 300,
    y: 300,
  });
});

test("a turned table takes up the space of its own shape", () => {
  const two = [
    { x: 300, y: 300, angle: 90 },
    { x: 600, y: 600, angle: 90 },
  ];
  expect(moveTable(two, 2, { x: 405, y: 300 }, room)).not.toBe(null);
  expect(moveTable(two, 2, { x: 300, y: 405 }, room)).toBe(null);
  expect(moveTable(two, 2, { x: 300, y: 420 }, room)).not.toBe(null);
  expect(stepSpot([{ x: 54, y: 300, angle: 90 }], 1, "left", room)).toEqual({ x: 53, y: 300 });
});

test("turned tables are pulled together too, when their sides fit", () => {
  const facing = [
    { x: 600, y: 600, angle: 270 },
    { x: 300, y: 300, angle: 90 },
  ];
  // Front against front, and side by side.
  expect(dropSpot(facing, 1, { x: 411, y: 308 }, room)).toEqual({ x: 405, y: 300 });
  const beside = [{ ...facing[0]!, angle: 90 }, facing[1]!];
  expect(dropSpot(beside, 1, { x: 306, y: 425 }, room)).toEqual({ x: 300, y: 420 });
});

test("slanted tables are pulled together along their own sides, and stay on half centimetres", () => {
  const slanted = [
    { x: 600, y: 600, angle: 45 },
    { x: 300, y: 300, angle: 45 },
  ];
  const spot = dropSpot(slanted, 1, { x: 388, y: 384 }, room)!;
  expect(spot).toEqual({ x: 385, y: 385 });
  expect(tablesBeside(slanted, 1, spot)).toEqual([2]);
  expect(tablesInLine(slanted, 1, { x: 400, y: 400 })).toEqual([2]);
  // One that is slanted and one that isn't have no sides that fit, so they are never in line.
  const mixed = [{ x: 600, y: 600 }, slanted[1]!];
  expect(tablesInLine(mixed, 1, { x: 450, y: 300 })).toEqual([]);
  expect(dropSpot(mixed, 1, { x: 450, y: 305 }, room)).toEqual({ x: 450, y: 305 });
});

test("a room isn't the same when a table has turned", () => {
  const turned = moveTable(start, 1, { ...start[0]!, angle: 45 }, room)!;
  expect(isSameRoom(start, turned)).toBe(false);
  expect(isSameRoom(start, moveTable(turned, 1, { ...start[0]!, angle: 0 }, room)!)).toBe(true);
});

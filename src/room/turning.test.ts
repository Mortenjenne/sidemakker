import { expect, test } from "vitest";
import { dropSpot, moveTable, stepSpot } from "./moving";
import { insideRoom, overlaps } from "./placing";
import type { Standing } from "./room";
import { turnSpot } from "./turning";

const room = { width: 800, depth: 800 };
const start: Standing[] = [118, 312, 506, 700].flatMap((y) =>
  [135, 400, 665].map((x) => ({ x, y })),
);

/** Turns a table as the teacher does, while it stays chosen. Gives the room after each turn. */
function turnAround(tables: readonly Standing[], table: number, times = 8) {
  const from = tables[table - 1]!;
  const rooms: (readonly Standing[])[] = [tables];
  for (let i = 0; i < times; i++) {
    const now = rooms.at(-1)!;
    rooms.push(moveTable(now, table, turnSpot(now, table, from, room)!, room)!);
  }
  return rooms.slice(1);
}

function expectRoomIsRight(tables: readonly Standing[]) {
  const placed = tables.map(({ x, y, angle = 0 }) => ({ x, y, angle }));
  expect(placed.every((each) => insideRoom(each, room))).toBe(true);
  for (const [i, one] of placed.entries())
    expect(placed.slice(i + 1).some((other) => overlaps(one, other))).toBe(false);
}

test("a table turns 45 degrees clockwise where it stands, and eight turns bring it back", () => {
  const rooms = turnAround([{ x: 303, y: 307 }], 1);
  expect(rooms.map(([table]) => table!.angle ?? 0)).toEqual([45, 90, 135, 180, 225, 270, 315, 0]);
  for (const [table] of rooms) expect(table).toMatchObject({ x: 303, y: 307 });
  // Without an angle, as it was, or a published plan would seem to be an old one.
  expect(rooms.at(-1)).toEqual([{ x: 303, y: 307 }]);
});

test("in a corner it steps aside, and eight turns still bring it back", () => {
  const corner = [{ x: 60, y: 52.5 }];
  const rooms = turnAround(corner, 1);
  expect(rooms[0]![0]).toEqual({ x: 80, y: 80, angle: 45 });
  expect(rooms[1]![0]).toEqual({ x: 60, y: 60, angle: 90 });
  rooms.forEach(expectRoomIsRight);
  expect(rooms.at(-1)).toEqual(corner);
});

test("so does one in the middle of a group, and the others stay where they are", () => {
  const group = [183, 303, 423].flatMap((x) => [202, 307, 412].map((y) => ({ x, y })));
  const rooms = turnAround(group, 5);
  for (const tables of rooms) {
    expectRoomIsRight(tables);
    expect(tables.toSpliced(4, 1)).toEqual(group.toSpliced(4, 1));
  }
  expect(rooms.at(-1)).toEqual(group);
});

test("without space anywhere it can't be turned, and a table that isn't there can't either", () => {
  const tight = { width: 120, depth: 105 };
  expect(turnSpot([{ x: 60, y: 52.5 }], 1, { x: 60, y: 52.5 }, tight)).toBe(null);
  expect(turnSpot(start, 13, { x: 60, y: 52.5 }, room)).toBe(null);
});

test("thousands of turns, drops and arrows never make tables overlap or leave the room", () => {
  // Chance that is the same every time, so a mistake can be found again.
  let seed = 34;
  const chance = (below: number) => {
    seed = (seed * 48_271) % 2_147_483_647;
    return seed % below;
  };
  let tables: readonly Standing[] = start;
  let steps = 0;
  for (let i = 0; i < 3000; i++) {
    const table = 1 + chance(12);
    const to = [
      () => turnSpot(tables, table, tables[table - 1]!, room),
      () => dropSpot(tables, table, { x: chance(1200) - 200, y: chance(1200) - 200 }, room),
      () => stepSpot(tables, table, (["left", "right", "up", "down"] as const)[chance(4)]!, room),
    ][i % 3]!();
    if (!to) continue;
    steps++;
    tables = moveTable(tables, table, to, room)!;
    // The server only takes half centimetres.
    for (const { x, y } of tables) expect([(x * 2) % 1, (y * 2) % 1]).toEqual([0, 0]);
    expectRoomIsRight(tables);
  }
  expect(steps).toBeGreaterThan(1500);
});

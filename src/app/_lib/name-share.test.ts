import { expect, test } from "vitest";
import { dropSpot, moveTable } from "../../room/moving";
import type { Standing } from "../../room/room";
import { turnSpot } from "../../room/turning";
import { nameShares } from "./name-share";
import { tableGrowth } from "./readable-width";

const room = { width: 800, depth: 800 };

test("names on tables that face the board, or away from it, use the whole width", () => {
  const tables = [
    { x: 300, y: 300 },
    { x: 420, y: 300, angle: 180 },
  ];
  expect(nameShares(tables, 1)).toEqual([0.9, 0.9]);
});

test("a turned table by itself lets a name reach a little past the edge", () => {
  for (const angle of [45, 90, 135, 225, 270, 315]) {
    const [share] = nameShares([{ x: 300, y: 300, angle }], 1);
    expect(share).toBeGreaterThan(0.5);
    expect(share).toBeLessThan(0.75);
  }
});

test("where two turned tables stand front against front, the names keep to their own half", () => {
  const facing = [
    { x: 300, y: 300, angle: 90 },
    { x: 405, y: 300, angle: 270 },
  ];
  // 60 of the 120 centimetres from the middle of one name to the middle of the next.
  for (const share of nameShares(facing, 1)) {
    expect(share).toBeLessThan(0.5);
    expect(share).toBeGreaterThan(0.4);
  }
  // With space between them, but drawn so large that they nearly touch, it is the same.
  const apart = [facing[0]!, { x: 510, y: 300, angle: 270 }];
  expect(nameShares(apart, 2)[0]).toBeCloseTo(nameShares(facing, 1)[0]!);
  expect(nameShares(apart, 1)[0]).toBeGreaterThan(0.6);
});

const box = (middle: { x: number; y: number }, width: number, height: number) => ({
  left: middle.x - width / 2,
  right: middle.x + width / 2,
  top: middle.y - height / 2,
  bottom: middle.y + height / 2,
});

/** The space that the names of a table may fill, as it is drawn. Worked out by turning the corners. */
function namesOf({ x, y, angle = 0 }: Standing, share: number, grow: number) {
  const radians = (angle * Math.PI) / 180;
  const at = (right: number, down: number) => ({
    x: x + grow * (right * Math.cos(radians) - down * Math.sin(radians)),
    y: y + grow * (right * Math.sin(radians) + down * Math.cos(radians)),
  });
  // The table top is 120 x 60, at the front of its 105.
  if (angle % 180 === 0) return [box(at(0, -22.5), 120 * grow, 60 * grow)];
  return [-30, 30].map((side) => box(at(side, -22.5), share * 120 * grow, 40 * grow));
}

test("however tables are turned and dropped, no names at two tables touch", () => {
  let seed = 7;
  const chance = (below: number) => {
    seed = (seed * 48_271) % 2_147_483_647;
    return seed % below;
  };
  for (let round = 0; round < 60; round++) {
    let tables: Standing[] = [150, 400, 650].flatMap((y) => [150, 400, 650].map((x) => ({ x, y })));
    for (let i = 0; i < 40; i++) {
      const table = 1 + chance(9);
      const to =
        i % 2 === 0
          ? turnSpot(tables, table, tables[table - 1]!, room)
          : dropSpot(tables, table, { x: 200 + chance(400), y: 200 + chance(400) }, room);
      if (to) tables = moveTable(tables, table, to, room)!;
    }
    const grow = tableGrowth(room, tables);
    const shares = nameShares(tables, grow);
    const names = tables.map((table, i) => namesOf(table, shares[i]!, grow));
    expect(Math.min(...shares)).toBeGreaterThan(0.3);
    names.forEach((own, i) => {
      for (const one of own)
        for (const other of names.slice(i + 1).flat()) {
          const isApart =
            one.right <= other.left ||
            other.right <= one.left ||
            one.bottom <= other.top ||
            other.bottom <= one.top;
          expect(isApart, JSON.stringify([tables, one, other])).toBe(true);
        }
    });
  }
});

test("names are still there if two tables overlap, as an older version could leave them", () => {
  const tables = [
    { x: 405, y: 292.5, angle: 135 },
    { x: 400, y: 400 },
  ];
  expect(Math.min(...nameShares(tables, 1))).toBeGreaterThanOrEqual(0.3);
});

import { expect, test } from "vitest";
import { dropSpot, heldSpot, linesTo, moveTable, tablesBeside, tablesInLine } from "./moving";
import type { Spot, Standing } from "./room";

/** Shapes that a teacher builds by hand: every table is dropped a little wrong, and lands right. */

const room = { width: 800, depth: 800 };
const WAITING: Standing = { x: 700, y: 700 };

/** Drops a table with this angle next to those that stand there already. */
const drop = (others: readonly Standing[], angle: number, at: Spot) =>
  dropSpot([{ ...WAITING, angle }, ...others], 1, at, room)!;

test("the arm of a horseshoe is flush with the end of the row behind it", () => {
  // The top of the table at the back is from 240 to 360, and its front edge is at 447.5.
  const back = [{ x: 300, y: 500 }];
  // The one in the left arm faces right. Its top is 60 wide, from 240, and it ends at 447.5.
  const left = drop(back, 90, { x: 241, y: 381 });
  expect(left).toEqual({ x: 247.5, y: 387.5 });
  // The right arm is the same in a mirror.
  const right = drop(back, 270, { x: 360, y: 380 });
  expect(right).toEqual({ x: 352.5, y: 387.5 });
  expect(tablesBeside([{ ...left, angle: 90 }, ...back], 1, left)).toEqual([2]);
});

test("the row can also start inside the arm, flush with the end of it", () => {
  // The arm faces right, with its front edge at 252.5, and ends at 460.
  const arm = [{ x: 200, y: 400, angle: 90 }];
  expect(drop(arm, 0, { x: 320, y: 446 })).toEqual({ x: 312.5, y: 452.5 });
});

test("front corners meet where the corner of the horseshoe is open", () => {
  const back = [{ x: 300, y: 500 }];
  // The corner at 240, 447.5 belongs to both tops.
  expect(drop(back, 90, { x: 181, y: 383 })).toEqual({ x: 187.5, y: 387.5 });
});

test("a slanted table rounds the corner: its front corners meet those of both neighbours", () => {
  const back = [{ x: 400, y: 600 }];
  const slanted = { ...drop(back, 45, { x: 255, y: 540 }), angle: 45 };
  expect(tablesBeside([slanted, ...back], 1, slanted)).toEqual([2]);
  const both = [...back, slanted];
  // From the front corner at 340, 547.5, and 120 along the slanted one.
  const corner = { x: 340 - 120 * Math.SQRT1_2, y: 547.5 - 120 * Math.SQRT1_2 };
  const arm = drop(both, 90, { x: corner.x - 45, y: corner.y - 52 });
  expect(Math.hypot(arm.x - (corner.x - 52.5), arm.y - (corner.y - 60))).toBeLessThan(1.5);
  expect(tablesBeside([{ ...arm, angle: 90 }, ...both], 1, arm)).toEqual([3]);
});

test("a table at the end of a group of four is flush with both", () => {
  // Front against front: the two tops are a square of 120 x 120 from 240, 240.
  const four = [
    { x: 300, y: 352.5 - 105, angle: 180 },
    { x: 300, y: 352.5 },
  ];
  const end = drop(four, 270, { x: 418, y: 305 });
  expect(end).toEqual({ x: 412.5, y: 300 });
  expect(tablesBeside([{ ...end, angle: 270 }, ...four], 1, end)).toEqual([2, 3]);
});

test("the two arms of a horseshoe come in line across the room, and a line shows it", () => {
  const left = [{ x: 200, y: 300, angle: 90 }];
  const right = drop(left, 270, { x: 560, y: 307 });
  expect(right).toEqual({ x: 560, y: 300 });
  const tables = [{ ...right, angle: 270 }, ...left];
  expect(tablesInLine(tables, 1, right)).toEqual([2]);
  expect(heldSpot(tables, 1, { x: 562, y: 305 }, right)).toEqual(right);
  // Back to back they have nothing to do with each other.
  expect(drop([{ x: 200, y: 300, angle: 270 }], 90, { x: 560, y: 307 })).toEqual({
    x: 560,
    y: 307,
  });
});

test("a line goes along what the tables have in common", () => {
  const row = { x: 300, y: 500 };
  // Side by side with a gap: through the middle of both tops.
  expect(linesTo([{ x: 450, y: 500 }, row], 1, { x: 450, y: 500 })).toEqual([
    { from: { x: 450, y: 477.5 }, to: { x: 300, y: 477.5 } },
  ]);
  // An arm with a gap to the row, flush with its end: along that edge.
  const arm = { x: 247.5, y: 367.5, angle: 90 };
  expect(linesTo([arm, row], 1, arm)).toEqual([
    { from: { x: 240, y: 367.5 }, to: { x: 240, y: 500 } },
  ]);
});

test("a whole horseshoe is built from tables dropped up to 8 cm wrong", () => {
  const wanted: Standing[] = [
    { x: 300, y: 600 },
    { x: 420, y: 600 },
    { x: 540, y: 600 },
    { x: 247.5, y: 487.5, angle: 90 },
    { x: 247.5, y: 367.5, angle: 90 },
    { x: 592.5, y: 487.5, angle: 270 },
    { x: 592.5, y: 367.5, angle: 270 },
  ];
  let built = [wanted[0]!];
  wanted.slice(1).forEach(({ x, y, angle = 0 }, i) => {
    const wrong = { x: x + [6, -7, 5, -6, 8, -4][i]!, y: y + [-5, 6, -8, 7, -3, 6][i]! };
    const tables = [...built, { x: 60, y: 60, angle }];
    const spot = dropSpot(tables, tables.length, wrong, room)!;
    built = moveTable(tables, tables.length, spot, room)!;
  });
  expect(built).toEqual(wanted);
});

test.each([0, 45, 90, 135, 180, 225, 270, 315])(
  "two tables click together front against front, so four sit face to face: %i degrees",
  (angle) => {
    const one: Standing = { x: 400, y: 400, angle };
    const opposite = (angle + 180) % 360;
    const radians = (angle * Math.PI) / 180;
    // Straight ahead of the students at the first one: 105 to the middle of the other.
    const ahead = { x: 400 + 105 * Math.sin(radians), y: 400 - 105 * Math.cos(radians) };
    for (const [aside, down] of [
      [7, -4],
      [-5, 6],
      [0, 0],
    ] as const) {
      const spot = drop([one], opposite, { x: ahead.x + aside, y: ahead.y + down });
      // Slanted ones stand on the nearest half centimetres.
      expect(Math.hypot(spot.x - ahead.x, spot.y - ahead.y)).toBeLessThan(0.75);
      expect(tablesBeside([{ ...spot, angle: opposite }, one], 1, spot)).toEqual([2]);
    }
  },
);

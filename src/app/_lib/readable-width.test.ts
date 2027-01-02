import { expect, test } from "vitest";
import { readableWidth } from "./readable-width";

const room = { width: 800, depth: 800 };
const at = (...places: [number, number][]) => places.map(([x, y]) => ({ x, y }));

test("a room with space around its tables fits on any phone", () => {
  expect(readableWidth(room, at([200, 200], [600, 600]))).toBe(null);
  expect(readableWidth(room, [])).toBe(null);
});

test("where two tables touch, a table is still 80 pixels wide", () => {
  const rem = readableWidth(room, at([300, 400], [420, 400], [100, 100]))!;
  // A table is 120 of the 800 centimetres.
  expect((rem * 16 * 120) / 800).toBeCloseTo(80);
});

test("the same goes for a table at a wall, and a larger room is drawn wider", () => {
  const atWall = at([60, 400]);
  expect(readableWidth(room, atWall)).toBeCloseTo(100 / 3);
  expect(readableWidth({ width: 1200, depth: 800 }, atWall)).toBeCloseTo(50);
});

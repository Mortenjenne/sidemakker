import { expect, test } from "vitest";
import { freeSpace, longestRun } from "./free-space";

const room = { width: 800, depth: 800 };
/** Against the left wall, looking away from it, so it takes the floor from 2.4 to 3.6 metres. */
const byTheWall = { x: 52.5, y: 300, angle: 90, names: [null, null] } as const;

test("shelves and plants give way for a table and its chairs, but may stand right beside it", () => {
  const isFree = freeSpace({ room, tables: [byTheWall] });
  const plant = { x: -3.7, z: -1, wide: 0.4, deep: 0.4 };
  expect(isFree(plant)).toBe(false);
  expect(isFree({ ...plant, z: -2 })).toBe(true);
  expect(isFree({ ...plant, x: -2.75 })).toBe(true);
});

test("the shelf gets the longest part of the wall that is free", () => {
  const isFree = freeSpace({ room, tables: [byTheWall] });
  const pieces = Array.from({ length: 8 }, (_, i) => ({ x: -3.8, z: i - 3.5, wide: 0.3, deep: 1 }));
  // The table takes the third and the fourth metre.
  expect(longestRun(pieces, isFree)).toEqual({ from: 0, to: 4 });
  expect(longestRun(pieces, () => false)).toBe(null);
});

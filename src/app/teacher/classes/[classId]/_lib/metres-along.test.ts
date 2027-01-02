import { expect, test } from "vitest";
import { metresAlong } from "./metres-along";

const written = (length: number) => metresAlong(length).map(({ metres }) => metres);

test("every metre is written along the wall, and the last one is where it ends", () => {
  expect(written(800)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  expect(metresAlong(800).map(({ share }) => share)).toEqual(written(800).map((at) => at / 8));
  expect(metresAlong(800).filter(({ isLast }) => isLast)).toHaveLength(1);
});

test("a wall that isn't a whole number of metres ends with its true length", () => {
  expect(written(375)).toEqual([0, 1, 2, 3, 3.75]);
  // 3 and 3.2 would be on top of each other.
  expect(written(320)).toEqual([0, 1, 2, 3.2]);
});

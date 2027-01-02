import { expect, test } from "vitest";
import { jumpOf } from "./movement/jump";
import { wordsAt } from "./words";

const NAMES = ["Alma", "Noah", "Ida", "Åse", "Bo"];
const jumps = NAMES.map((_, i) => jumpOf(i));
const at = (t: number) => wordsAt(t, jumps, NAMES);

test("the names come two by two, when each of them lands", () => {
  // The first lands at 32, and the next ones at 32.55, 33.75, 34.3 and 35.5.
  expect(at(31.7).landed).toEqual([]);
  expect(at(31.8).landed).toEqual(["Alma"]);
  expect(at(32.4).landed).toEqual(["Alma", "Noah"]);
  expect(at(33.6).landed).toEqual(["Ida"]);
  expect(at(34.2).landed).toEqual(["Ida", "Åse"]);
  // The last one is alone at the table.
  expect(at(35.4).landed).toEqual(["Bo"]);
  expect(at(38.2).landed).toEqual([]);
});

test("it counts those who are still in the air", () => {
  expect(at(8).inAir).toBe(0);
  expect(at(20).inAir).toBe(5);
  expect(at(32.1).inAir).toBe(4);
  expect(at(40).inAir).toBe(0);
});

import { expect, test } from "vitest";
import { jumpsOf } from "./movement/jump";
import type { Plan } from "./movement/seats";
import { wordsAt } from "./words";

const plan: Plan = {
  room: { width: 800, depth: 800 },
  tables: [
    { x: 200, y: 200, names: ["Alma", "Noah"] },
    { x: 400, y: 200, number: 7, names: [null, "Bo"] },
    { x: 600, y: 200, names: ["Ida", "Åse"] },
  ],
};
const jumps = jumpsOf(plan, [
  { name: "Noah", table: 0, side: 1, pair: 0 },
  { name: "Alma", table: 0, side: 0, pair: 0 },
  { name: "Bo", table: 1, side: 1, pair: 1 },
  { name: "Ida", table: 2, side: 0, pair: 2 },
  { name: "Åse", table: 2, side: 1, pair: 2 },
]);
const at = (t: number) => wordsAt(t, jumps);

test("the names come two by two with their table, when each of them lands", () => {
  // The first lands at 32, and the next ones at 32.55, 33.75, 35.5 and 36.05.
  expect(at(31.7).landed).toEqual([]);
  expect(at(31.8).landed).toEqual(["Noah"]);
  expect(at(32.4)).toMatchObject({ landed: ["Noah", "Alma"], table: 1 });
  // He is alone at a table with a number of its own.
  expect(at(33.6)).toMatchObject({ landed: ["Bo"], table: 7 });
  expect(at(35.4).landed).toEqual(["Ida"]);
  expect(at(36).landed).toEqual(["Ida", "Åse"]);
  expect(at(38.7)).toMatchObject({ landed: [], table: null });
});

test("it counts those who are still in the air", () => {
  expect(at(8).inAir).toBe(0);
  expect(at(20).inAir).toBe(5);
  expect(at(32.1).inAir).toBe(4);
  expect(at(40).inAir).toBe(0);
});

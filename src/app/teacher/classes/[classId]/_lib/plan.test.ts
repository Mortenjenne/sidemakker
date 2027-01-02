import { expect, test } from "vitest";
import { changePlan, openPlan } from "./plan";

test("a class without a plan opens with every seat free", () => {
  expect(openPlan([], 2).seats).toEqual([null, null, null, null]);
});

test("a saved plan opens as it was, also when the room has more tables than it did then", () => {
  expect(openPlan(["alma", null], 2).seats).toEqual(["alma", null, null, null]);
});

test("seating everyone puts them in their new seats", () => {
  const plan = changePlan(openPlan(["alma", "bo"], 1), {
    type: "seat everyone",
    seats: ["bo", "alma"],
  });
  expect(plan.seats).toEqual(["bo", "alma"]);
});

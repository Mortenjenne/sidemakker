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
    result: { ok: true, seats: ["bo", "alma"] },
  });
  expect(plan.seats).toEqual(["bo", "alma"]);
  expect(plan.problem).toBeNull();
});

test("when everyone can't be seated, nobody is moved, and the reason is kept", () => {
  const before = openPlan(["alma", "bo"], 1);
  const plan = changePlan(before, {
    type: "seat everyone",
    result: { ok: false, reason: "seats", missing: 3 },
  });
  // The very same seats, because that is how the page knows that nothing needs to be published.
  expect(plan.seats).toBe(before.seats);
  expect(plan.problem).toEqual({ ok: false, reason: "seats", missing: 3 });
});

test("the reason is gone when it works the next time", () => {
  const failed = changePlan(openPlan([], 1), {
    type: "seat everyone",
    result: { ok: false, reason: "rules" },
  });
  const plan = changePlan(failed, {
    type: "seat everyone",
    result: { ok: true, seats: ["alma", null] },
  });
  expect(plan.problem).toBeNull();
});

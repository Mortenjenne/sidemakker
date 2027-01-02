import { expect, test } from "vitest";
import { changePlan, openPlan, type Change, type Plan } from "./plan";

const after = (plan: Plan, ...changes: Change[]) => changes.reduce(changePlan, plan);
const seated = () => openPlan(["alma", "bo", "clara", null], [], 2);

test("a class without a plan opens with every seat free", () => {
  expect(openPlan([], [], 2).seats).toEqual([null, null, null, null]);
});

test("a saved plan opens as it was, also when the room has more tables than it did then", () => {
  expect(openPlan(["alma", null], [], 2).seats).toEqual(["alma", null, null, null]);
});

test("seating everyone puts them in their new seats", () => {
  const plan = after(openPlan(["alma", "bo"], [], 1), {
    type: "seat everyone",
    seats: ["bo", "alma"],
  });
  expect(plan.seats).toEqual(["bo", "alma"]);
});

test("moving to a taken seat swaps the two, and a free one leaves the old seat empty", () => {
  const swapped = after(seated(), { type: "move", student: "alma", to: 2 });
  expect(swapped.seats).toEqual(["clara", "bo", "alma", null]);
  const moved = after(seated(), { type: "move", student: "alma", to: 3 });
  expect(moved.seats).toEqual([null, "bo", "clara", "alma"]);
});

test("someone who waits takes the seat, and the one who sat there waits instead", () => {
  const free = after(seated(), { type: "move", student: "dagny", to: 3 });
  expect(free.seats).toEqual(["alma", "bo", "clara", "dagny"]);
  const taken = after(seated(), { type: "move", student: "dagny", to: 0 });
  expect(taken.seats).toEqual(["dagny", "bo", "clara", null]);
});

test("a student can be taken off their seat", () => {
  const plan = after(seated(), { type: "take off", student: "bo" });
  expect(plan.seats).toEqual(["alma", null, "clara", null]);
});

test("one step is taken back, whatever it was, and only one", () => {
  const changes: Change[] = [
    { type: "move", student: "alma", to: 2 },
    { type: "move", student: "dagny", to: 0 },
    { type: "take off", student: "bo" },
    { type: "seat everyone", seats: ["clara", "alma", null, "bo"] },
  ];
  for (const change of changes) {
    const first = after(seated(), { type: "move", student: "clara", to: 3 });
    const back = after(first, change, { type: "undo" });
    expect(back.seats).toBe(first.seats);
    expect(after(back, { type: "undo" })).toBe(back);
  }
});

test("a change that changes nothing doesn't use up the undo", () => {
  const moved = after(seated(), { type: "move", student: "alma", to: 2 });
  expect(after(moved, { type: "move", student: "alma", to: 2 })).toBe(moved);
  expect(after(moved, { type: "take off", student: "dagny" })).toBe(moved);
  expect(after(seated(), { type: "undo" }).before).toBe(null);
});

test("seating everyone where they are already is no change", () => {
  const moved = after(seated(), { type: "move", student: "alma", to: 2 });
  expect(after(moved, { type: "seat everyone", seats: [...moved.seats] })).toBe(moved);
});

test("a plan remembers what chance made of it, also through moves and undo", () => {
  const seats = ["bo", "alma", null, "clara"];
  const random = after(seated(), { type: "seat everyone", seats });
  const moved = after(random, { type: "move", student: "bo", to: 2 });
  expect(moved.randomized).toBe(seats);
  expect(after(moved, { type: "undo" }).randomized).toBe(seats);
  expect(after(random, { type: "undo" }).randomized).toBe(null);
});

const locked = (...students: string[]) =>
  after(seated(), ...students.map((student): Change => ({ type: "lock", student })));

test("a locked student who is moved or swapped is locked to the new seat", () => {
  const swapped = after(locked("alma"), { type: "move", student: "bo", to: 0 });
  expect(swapped.seats).toEqual(["bo", "alma", "clara", null]);
  expect(swapped.locked).toEqual(["alma"]);
  expect(after(locked("alma"), { type: "move", student: "alma", to: 3 }).locked).toEqual(["alma"]);
});

test("a student who goes to the waiting list loses the lock, also when someone takes the seat", () => {
  const both = locked("alma", "bo");
  expect(after(both, { type: "take off", student: "alma" }).locked).toEqual(["bo"]);
  expect(after(both, { type: "move", student: "dagny", to: 0 }).locked).toEqual(["bo"]);
});

test("locking and unlocking move nobody, and each is one step to take back", () => {
  const one = locked("alma");
  const both = after(one, { type: "lock", student: "bo" });
  expect(both.locked).toEqual(["alma", "bo"]);
  expect(both.seats).toBe(one.seats);
  expect(after(both, { type: "undo" }).locked).toEqual(["alma"]);
  const open = after(both, { type: "unlock", student: "alma" });
  expect(open.locked).toEqual(["bo"]);
  expect(after(open, { type: "undo" }).locked).toEqual(["alma", "bo"]);
  const none = after(both, { type: "unlock everyone" });
  expect(none.locked).toEqual([]);
  expect(after(none, { type: "undo" }).locked).toEqual(["alma", "bo"]);
});

test("taking a move back brings back the lock that went with it", () => {
  const off = after(locked("alma"), { type: "take off", student: "alma" });
  expect(after(off, { type: "undo" }).locked).toEqual(["alma"]);
});

test("only someone with a seat can be locked, and twice is once", () => {
  const one = locked("alma");
  expect(after(one, { type: "lock", student: "dagny" })).toBe(one);
  expect(after(one, { type: "lock", student: "alma" })).toBe(one);
  expect(after(one, { type: "unlock", student: "bo" })).toBe(one);
  expect(after(seated(), { type: "unlock everyone" }).before).toBe(null);
});

import { expect, test } from "vitest";
import { arrange, type Task } from "./arrange";
import { brokenRules, neighbours, splitPairs, type Pair, type Seats } from "./pairs";

const names = (n: number) => Array.from({ length: n }, (_, i) => `s${i}`);

type Short = Partial<Task> & { students: string[]; apart?: Pair[]; together?: Pair[] };
const run = ({ apart = [], together = [], ...task }: Short) =>
  arrange({ tables: Math.ceil(task.students.length / 2), rules: { apart, together }, ...task });

function seatsOf(task: Short): Seats {
  const result = run(task);
  if (!result.ok) throw new Error(`Not possible: ${result.reason}`);
  return result.seats;
}

const seated = (seats: Seats) => seats.filter((student) => student !== null);
const alone = (seats: Seats) => seated(seats).length - neighbours(seats).length * 2;

test("every student gets exactly one seat", () => {
  const seats = seatsOf({ students: names(24) });
  expect(seats).toHaveLength(24);
  expect(seated(seats).toSorted()).toEqual(names(24).toSorted());
});

test("students who should be kept apart never share a table", () => {
  const apart: Pair[] = [
    ["s0", "s1"],
    ["s0", "s2"],
    ["s3", "s4"],
    ["s5", "s6"],
  ];
  for (let i = 0; i < 300; i++) {
    expect(brokenRules(seatsOf({ students: names(8), apart }), apart)).toEqual([]);
  }
});

test("says so when the rules cannot be followed", () => {
  expect(run({ students: names(2), apart: [["s0", "s1"]] })).toEqual({
    ok: false,
    reason: "rules",
  });
});

test("says how many are missing a seat", () => {
  expect(run({ students: names(7), tables: 2 })).toEqual({
    ok: false,
    reason: "seats",
    missing: 3,
  });
});

test("one student too many is one missing seat", () => {
  expect(run({ students: names(5), tables: 2 })).toMatchObject({ reason: "seats", missing: 1 });
});

test("the same student twice is a mistake, and never makes someone disappear", () => {
  expect(() => run({ students: ["s0", "s0", "s1"] })).toThrow("twice");
});

test("a locked student keeps the seat", () => {
  for (let i = 0; i < 100; i++) {
    expect(seatsOf({ students: names(10), locked: new Map([["s7", 3]]) })[3]).toBe("s7");
  }
});

test("two locked students at one table stay there, unless they must be apart", () => {
  const locked = new Map([
    ["s0", 2],
    ["s1", 3],
  ]);
  const seats = seatsOf({ students: names(6), locked, previous: [["s0", "s1"]] });
  expect(seats.slice(2, 4)).toEqual(["s0", "s1"]);
  expect(run({ students: names(6), locked, apart: [["s0", "s1"]] }).ok).toBe(false);
  expect(run({ students: names(6), locked, together: [["s0", "s2"]] }).ok).toBe(false);
});

test("locked students at more tables than needed are left where they are", () => {
  const locked = new Map([
    ["s0", 0],
    ["s1", 2],
    ["s2", 4],
  ]);
  const seats = seatsOf({
    students: names(4),
    tables: 4,
    locked,
    apart: [
      ["s3", "s0"],
      ["s3", "s1"],
    ],
  });
  expect([seats[0], seats[2], seats[4], seats[5]]).toEqual(["s0", "s1", "s2", "s3"]);
});

test("avoids the same neighbour as last time when possible", () => {
  const previous: Pair[] = [
    ["s0", "s1"],
    ["s2", "s3"],
    ["s4", "s5"],
    ["s6", "s7"],
  ];
  for (let i = 0; i < 100; i++) {
    expect(brokenRules(seatsOf({ students: names(8), previous }), previous)).toEqual([]);
  }
});

test("lets as few as possible meet again when the rules leave no other way", () => {
  // s0 can only sit with s1. The other four can still change.
  const apart: Pair[] = ["s2", "s3", "s4", "s5"].map((other) => ["s0", other]);
  const previous: Pair[] = [
    ["s0", "s1"],
    ["s2", "s3"],
    ["s4", "s5"],
  ];
  for (let i = 0; i < 100; i++) {
    const seats = seatsOf({ students: names(6), apart, previous });
    expect(brokenRules(seats, previous)).toEqual([["s0", "s1"]]);
  }
});

test("only one student sits alone when the number is odd, and nobody when it is even", () => {
  for (let i = 0; i < 100; i++) {
    expect(alone(seatsOf({ students: names(9), tables: 7 }))).toBe(1);
    expect(alone(seatsOf({ students: names(10), tables: 7 }))).toBe(0);
  }
});

test("students who should sit together always share a table", () => {
  const together: Pair[] = [
    ["s0", "s5"],
    ["s2", "s7"],
    ["s3", "s4"],
  ];
  const apart: Pair[] = [
    ["s0", "s1"],
    ["s6", "s9"],
  ];
  for (let i = 0; i < 300; i++) {
    const seats = seatsOf({ students: names(12), together, apart });
    expect(splitPairs(seats, together)).toEqual([]);
    expect(brokenRules(seats, apart)).toEqual([]);
  }
});

test("works when every student has a partner, and when one sits alone", () => {
  const together = Array.from({ length: 12 }, (_, i): Pair => [`s${i}`, `s${i + 12}`]);
  for (const n of [24, 25]) {
    for (let i = 0; i < 50; i++) {
      expect(splitPairs(seatsOf({ students: names(n), tables: 13, together }), together)).toEqual(
        [],
      );
    }
  }
});

test("a partner is seated next to a locked student", () => {
  for (let i = 0; i < 100; i++) {
    const locked = new Map([["s1", 4]]);
    const seats = seatsOf({ students: names(9), tables: 6, together: [["s1", "s2"]], locked });
    expect(seats.slice(4, 6)).toEqual(["s1", "s2"]);
  }
});

test("partners may sit together again even if they did last time", () => {
  const together: Pair[] = [["s0", "s1"]];
  const previous: Pair[] = [
    ["s0", "s1"],
    ["s2", "s3"],
  ];
  for (let i = 0; i < 100; i++) {
    const seats = seatsOf({ students: names(6), together, previous });
    expect(splitPairs(seats, together)).toEqual([]);
    expect(brokenRules(seats, [["s2", "s3"]])).toEqual([]);
  }
});

test("says so when partners are locked at different tables", () => {
  const locked = new Map([
    ["s0", 0],
    ["s1", 2],
  ]);
  expect(run({ students: names(4), together: [["s0", "s1"]], locked }).ok).toBe(false);
});

test("says so when a partner isn't in the class", () => {
  for (const size of [3, 4]) {
    expect(run({ students: names(size), together: [["s0", "gone"]] }).ok).toBe(false);
    expect(run({ students: names(size), together: [["gone", "s0"]] }).ok).toBe(false);
  }
});

test("everyone meets everyone sooner or later, at every table", () => {
  const neighboursOfFirst = new Set<string>();
  const seatsOfFirst = new Set<number>();
  for (let i = 0; i < 400; i++) {
    const seats = seatsOf({ students: names(12) });
    const seat = seats.indexOf("s0");
    seatsOfFirst.add(seat);
    neighboursOfFirst.add(seats[seat ^ 1]!);
  }
  expect(neighboursOfFirst.size).toBe(11);
  expect(seatsOfFirst.size).toBe(12);
});

test("finds the only way that works, even if it is hidden", () => {
  // Everyone may only sit with the one opposite. Trying at random almost never finds it.
  const students = names(30);
  const apart = students.flatMap((a, i) =>
    students.slice(i + 1).flatMap((b, j): Pair[] => (i + 1 + j === 29 - i ? [] : [[a, b]])),
  );
  const seats = seatsOf({ students, apart });
  expect(brokenRules(seats, apart)).toEqual([]);
  expect(neighbours(seats)).toHaveLength(15);
});

test("an empty class is no problem", () => {
  expect(run({ students: [], tables: 2 })).toEqual({ ok: true, seats: [null, null, null, null] });
});

test("a class of 30 with many rules is seated in well under 0.1 seconds", () => {
  const students = names(30);
  const apart = Array.from({ length: 60 }, (_, i): Pair => [`s${i % 30}`, `s${(i * 7 + 3) % 30}`]);
  const start = performance.now();
  for (let i = 0; i < 20; i++) run({ students, apart });
  expect((performance.now() - start) / 20).toBeLessThan(100);
});

test("locked students side by side use one table, so there may be no room for someone alone", () => {
  // Two locked at the first table and one at the second. The fourth may not join, and has to.
  const locked = new Map([
    ["s0", 0],
    ["s1", 1],
    ["s2", 2],
  ]);
  const apart: Pair[] = [["s2", "s3"]];
  expect(run({ students: names(4), tables: 3, locked, apart }).ok).toBe(false);
  expect(run({ students: names(4), tables: 3, locked }).ok).toBe(true);
});

test("everyone gets to sit alone sooner or later", () => {
  const wasAlone = new Set<string>();
  for (let i = 0; i < 1000; i++) {
    const seats = seatsOf({ students: names(23) });
    wasAlone.add(seats.find((student, seat) => student !== null && !seats[seat ^ 1])!);
  }
  expect(wasAlone.size).toBe(23);
});

const lock = (...locks: [string, number][]) =>
  run({ students: names(4), tables: 2, locked: new Map(locks) });

test("a lock that can't be right is refused loudly, so nobody disappears", () => {
  expect(() => lock(["s0", 1], ["s1", 1])).toThrow("same seat");
  expect(() => lock(["gone", 1])).toThrow("isn't in the class");
  expect(() => lock(["s0", 4])).toThrow("isn't there");
  expect(() => lock(["s0", -1])).toThrow("isn't there");
});

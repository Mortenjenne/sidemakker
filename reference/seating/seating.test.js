import test from "node:test";
import assert from "node:assert/strict";
import { arrange, neighbours, brokenRules, splitPairs, ruleProblem } from "./seating.js";

const names = (n) => Array.from({ length: n }, (_, i) => `s${i}`);
const run = (o) => arrange({ apart: [], previous: [], locked: {}, ...o });

test("every student gets exactly one seat", () => {
  const { seats } = run({ students: names(24), tables: 12 });
  assert.equal(seats.length, 24);
  assert.deepEqual([...seats].toSorted(), names(24).toSorted());
});

test("students who should be kept apart never share a table", () => {
  const apart = [
    ["s0", "s1"],
    ["s0", "s2"],
    ["s3", "s4"],
    ["s5", "s6"],
  ];
  for (let i = 0; i < 300; i++) {
    const r = run({ students: names(8), tables: 4, apart });
    assert.equal(r.ok, true);
    assert.deepEqual(brokenRules(r.seats, apart), []);
  }
});

test("says so when the rules cannot be followed", () => {
  const r = run({ students: names(2), tables: 1, apart: [["s0", "s1"]] });
  assert.equal(r.ok, false);
  assert.equal(r.reason, "rules");
});

test("says so when there are more students than seats", () => {
  const r = run({ students: names(5), tables: 2 });
  assert.equal(r.ok, false);
  assert.equal(r.reason, "seats");
});

test("a locked student keeps the seat", () => {
  for (let i = 0; i < 100; i++) {
    assert.equal(run({ students: names(10), tables: 5, locked: { s7: 3 } }).seats[3], "s7");
  }
});

test("avoids the same neighbour as last time when possible", () => {
  const previous = [
    ["s0", "s1"],
    ["s2", "s3"],
    ["s4", "s5"],
    ["s6", "s7"],
  ];
  for (let i = 0; i < 100; i++) {
    const { seats } = run({ students: names(8), tables: 4, previous });
    assert.deepEqual(brokenRules(seats, previous), []);
  }
});

test("only one student sits alone when the number is odd", () => {
  for (let i = 0; i < 100; i++) {
    const { seats } = run({ students: names(9), tables: 7 });
    assert.equal(neighbours(seats).length, 4);
  }
});

test("results differ from time to time", () => {
  const seen = new Set();
  for (let i = 0; i < 20; i++) seen.add(run({ students: names(12), tables: 6 }).seats.join());
  assert.ok(seen.size > 15);
});

test("students who should sit together always share a table", () => {
  const together = [
      ["s0", "s5"],
      ["s2", "s7"],
      ["s3", "s4"],
    ],
    apart = [
      ["s0", "s1"],
      ["s6", "s9"],
    ];
  for (let i = 0; i < 300; i++) {
    const r = run({ students: names(12), tables: 6, together, apart });
    assert.equal(r.ok, true);
    assert.deepEqual(splitPairs(r.seats, together), []);
    assert.deepEqual(brokenRules(r.seats, apart), []);
  }
});

test("works when every student has a partner, and when one sits alone", () => {
  const together = Array.from({ length: 12 }, (_, i) => [`s${i}`, `s${i + 12}`]);
  for (const n of [24, 25]) {
    for (let i = 0; i < 50; i++) {
      const r = run({ students: names(n), tables: 13, together });
      assert.equal(r.ok, true);
      assert.deepEqual(splitPairs(r.seats, together), []);
    }
  }
});

test("a partner is seated next to a locked student", () => {
  for (let i = 0; i < 100; i++) {
    const r = run({ students: names(9), tables: 6, together: [["s1", "s2"]], locked: { s1: 4 } });
    assert.equal(r.seats[4], "s1");
    assert.equal(r.seats[5], "s2");
  }
});

test("partners may sit together again even if they did last time", () => {
  const together = [["s0", "s1"]],
    previous = [
      ["s0", "s1"],
      ["s2", "s3"],
    ];
  for (let i = 0; i < 100; i++) {
    const r = run({ students: names(6), tables: 3, together, previous });
    assert.deepEqual(splitPairs(r.seats, together), []);
    assert.deepEqual(brokenRules(r.seats, [["s2", "s3"]]), []);
  }
});

test("says so when partners are locked at different tables", () => {
  const r = run({
    students: names(4),
    tables: 2,
    together: [["s0", "s1"]],
    locked: { s0: 0, s1: 2 },
  });
  assert.equal(r.ok, false);
  assert.equal(r.reason, "rules");
});

test("a new rule is refused when it contradicts the others", () => {
  const rules = { apart: [["a", "b"]], together: [["c", "d"]] };
  assert.equal(ruleProblem("together", ["a", "e"], rules), null);
  assert.equal(ruleProblem("apart", ["a", "e"], rules), null);
  assert.equal(ruleProblem("apart", ["a", "a"], rules), "same");
  assert.equal(ruleProblem("apart", ["b", "a"], rules), "exists");
  assert.equal(ruleProblem("together", ["b", "a"], rules), "opposite");
  assert.equal(ruleProblem("apart", ["d", "c"], rules), "opposite");
  assert.equal(ruleProblem("together", ["e", "c"], rules), "partner");
});

import { expect, test } from "vitest";
import { explain } from "./explain";
import type { Pair, Rules } from "./pairs";

const names = (n: number) => Array.from({ length: n }, (_, i) => `s${i}`);
const pairs = (students: string[]) =>
  students.flatMap((one, i) => students.slice(i + 1).map((other): Pair => [one, other]));
const apartFromAll = (one: string, students: string[]) =>
  students.filter((other) => other !== one).map((other): Pair => [one, other]);

test("says nothing when the rules can be followed", () => {
  expect(explain(names(6), { apart: [["s0", "s1"]], together: [["s2", "s3"]] })).toBe(null);
  expect(explain([], { apart: [], together: [] })).toBe(null);
});

test("leaves out the rules that have nothing to do with it", () => {
  const apart = apartFromAll("s0", names(6));
  const rules: Rules = { apart: [["s1", "s2"], ...apart, ["s3", "s4"]], together: [["s4", "s5"]] };
  const group = explain(names(6), rules)!;
  // s0 can't sit with s4 or s5 because they sit together, so those two rules aren't needed.
  expect(group.together).toEqual([["s4", "s5"]]);
  expect(group.apart.toSorted()).toEqual(apart.slice(0, 3));
});

test("when one group is solved, the other is shown", () => {
  // Neither s0 nor s1 may sit with anyone.
  const students = names(10);
  const s0 = apartFromAll("s0", students);
  const s1 = apartFromAll("s1", students);
  const apart = [...s0, ...s1.slice(1)];
  const first = explain(students, { apart, together: [] })!;
  expect(first.apart).toHaveLength(9);

  // Removes a rule that is only about one of them.
  const solved = first.apart.at(-1)!;
  const left = apart.filter((rule) => rule !== solved);
  const second = explain(students, { apart: left, together: [] })!;
  const other = solved.includes("s0") ? "s1" : "s0";
  expect(second.apart).toHaveLength(9);
  expect(second.apart.every((rule) => rule.includes(other))).toBe(true);
  // Not the same one as before, because both can't sit with that student.
  const last = second.apart.at(-2)!;
  expect(explain(students, { apart: left.filter((rule) => rule !== last), together: [] })).toBe(
    null,
  );
});

test("two groups without a rule in common are shown one at a time", () => {
  // s0 may sit with nobody, and six others can't all get one of the four who are left.
  const students = names(10);
  const alone = apartFromAll("s0", students);
  const six = pairs(students.slice(1, 7));
  expect(explain(students, { apart: [...six, ...alone], together: [] })?.apart).toEqual(alone);
  const second = explain(students, { apart: [...six, ...alone.slice(1)], together: [] });
  expect(second).not.toBe(null);
  // Without the six, s0 was all that was wrong.
  expect(explain(students, { apart: alone.slice(1), together: [] })).toBe(null);
  expect(explain(students, { apart: six, together: [] })?.apart).toEqual(six);
});

test("the rules of the same student stand together, and the busiest student comes first", () => {
  // Four who must all sit apart, in a class with only two others.
  const apart: Pair[] = [
    ["s1", "s2"],
    ["s3", "s0"],
    ["s0", "s1"],
    ["s2", "s3"],
    ["s0", "s2"],
    ["s3", "s1"],
    ["s3", "s4"],
  ];
  expect(explain(names(6), { apart, together: [] })?.apart).toEqual([
    ["s3", "s0"],
    ["s3", "s1"],
    ["s2", "s3"],
    ["s0", "s1"],
    ["s0", "s2"],
    ["s1", "s2"],
  ]);
});

test("the rules of one student follow the class list, whatever other rules there are", () => {
  const apart = apartFromAll("s0", names(8));
  const others: Pair[] = [["s5", "s6"]];
  expect(explain(names(8), { apart: [...others, ...apart.toReversed()], together: [] })).toEqual({
    apart,
    together: [],
  });
});

test("a class of 30 with many rules is explained in less than half a second", () => {
  const students = names(30);
  const tasks: Rules[] = [
    { apart: pairs(students), together: [] },
    { apart: pairs(students).toReversed(), together: [] },
    { apart: pairs(students.slice(0, 16)), together: [] },
    { apart: apartFromAll("s0", students), together: [] },
    { apart: pairs(students.slice(0, 15)), together: [["s28", "s29"]] },
  ];
  for (const rules of tasks) {
    const start = performance.now();
    expect(explain(students, rules)).not.toBe(null);
    expect(performance.now() - start).toBeLessThan(500);
  }
});

test("locks can be what makes a rule impossible, and then only the rules they touch are shown", () => {
  const rules: Rules = {
    apart: [
      ["s0", "s1"],
      ["s2", "s3"],
    ],
    together: [["s4", "s5"]],
  };
  expect(explain(names(6), rules)).toBe(null);
  const neighbours = new Map([
    ["s0", 8],
    ["s1", 9],
  ]);
  expect(explain(names(6), rules, neighbours)).toEqual({ apart: [["s0", "s1"]], together: [] });
  const split = new Map([
    ["s4", 0],
    ["s5", 2],
  ]);
  expect(explain(names(6), rules, split)).toEqual({ apart: [], together: [["s4", "s5"]] });
  expect(explain(names(6), rules, new Map([["s4", 11]]))).toBe(null);
});

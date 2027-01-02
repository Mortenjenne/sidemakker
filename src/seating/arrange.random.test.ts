import { expect, test } from "vitest";
import { arrange } from "./arrange";
import { explain } from "./explain";
import { brokenRules, KINDS, neighbours, PairSet, splitPairs, type Pair } from "./pairs";

const pick = (max: number) => Math.floor(Math.random() * max);

function randomClass(size: number) {
  const students = Array.from({ length: size }, (_, i) => `s${i}`);
  const together: Pair[] = Array.from({ length: pick(Math.floor(size / 3) + 1) }, (_, i) => [
    `s${i * 2}`,
    `s${i * 2 + 1}`,
  ]);
  const taken = new PairSet(together);
  const apart = Array.from({ length: pick(size * 2) }, (): Pair => [
    `s${pick(size)}`,
    `s${pick(size)}`,
  ]).filter(([a, b]) => a !== b && !taken.has(a, b));
  return { students, tables: Math.ceil(size / 2) + pick(3), rules: { apart, together } };
}

type Class = ReturnType<typeof randomClass>;

/** Tries every way of pairing. Slow, but so simple that it can be trusted. */
function canBeDone({ rules }: Class, left: readonly string[], mayBeAlone: boolean): boolean {
  const apart = new PairSet(rules.apart);
  const together = new PairSet(rules.together);
  const [first, ...rest] = left;
  if (first === undefined) return true;
  if (mayBeAlone && !together.includes(first) && canBeDone({ rules } as Class, rest, false)) {
    return true;
  }
  return rest.some((other) => {
    if (apart.has(first, other)) return false;
    if ((together.includes(first) || together.includes(other)) && !together.has(first, other)) {
      return false;
    }
    const others = rest.filter((student) => student !== other);
    return canBeDone({ rules } as Class, others, mayBeAlone);
  });
}

test("no rule is broken quietly in thousands of random classes", () => {
  for (let i = 0; i < 5000; i++) {
    const task = randomClass(1 + pick(32));
    const result = arrange(task);
    if (!result.ok) continue;
    const { seats } = result;
    const about = JSON.stringify(task);
    expect(brokenRules(seats, task.rules.apart), about).toEqual([]);
    expect(splitPairs(seats, task.rules.together), about).toEqual([]);
    const seated = seats.filter((student) => student !== null);
    expect(seated.toSorted(), about).toEqual(task.students.toSorted());
    expect(seated.length - neighbours(seats).length * 2, about).toBe(task.students.length % 2);
  }
});

test("says that it can't be done only when it really can't", () => {
  const answers = { yes: 0, no: 0 };
  for (let i = 0; i < 3000; i++) {
    const task = randomClass(2 + pick(8));
    const { ok } = arrange(task);
    const possible = canBeDone(task, task.students, task.students.length % 2 === 1);
    expect(ok, JSON.stringify(task)).toBe(possible);
    answers[ok ? "yes" : "no"]++;
  }
  // The test is worth nothing if the classes are all of one kind.
  expect(answers.yes).toBeGreaterThan(300);
  expect(answers.no).toBeGreaterThan(300);
});

test("the rules that are shown can't be followed together, and can without any one of them", () => {
  let shown = 0;
  for (let i = 0; i < 3000; i++) {
    const task = randomClass(2 + pick(7));
    const { students, rules } = task;
    const canFollow = (some: Class["rules"], everyone = students) =>
      canBeDone({ ...task, rules: some }, everyone, everyone.length % 2 === 1);
    const group = explain(students, rules) as Class["rules"] | null;
    const about = JSON.stringify({ task, group });
    expect(group === null, about).toBe(canFollow(rules));
    if (!group) continue;
    shown++;
    expect(canFollow(group), about).toBe(false);
    for (const kind of KINDS) {
      for (const rule of group[kind]) {
        expect(rules[kind], about).toContain(rule);
        const without = { ...group, [kind]: group[kind].filter((other) => other !== rule) };
        expect(canFollow(without), about).toBe(true);
      }
    }
    // An even number is always part of the reason: with one more, someone could sit alone.
    if (students.length % 2 === 0) {
      expect(canFollow(group, [...students, "one more"]), about).toBe(true);
    }
  }
  expect(shown).toBeGreaterThan(300);
});

/** The fewest old neighbours who must meet again, by trying everything. Infinity if it can't be done. */
function fewestRepeats(
  { rules }: Class,
  previous: PairSet,
  left: readonly string[],
  mayBeAlone: boolean,
): number {
  const [first, ...rest] = left;
  if (first === undefined) return 0;
  const apart = new PairSet(rules.apart);
  const alone = mayBeAlone ? fewestRepeats({ rules } as Class, previous, rest, false) : Infinity;
  const withSomeone = rest
    .filter((other) => !apart.has(first, other))
    .map((other) => {
      const others = rest.filter((student) => student !== other);
      const repeat = previous.has(first, other) ? 1 : 0;
      return repeat + fewestRepeats({ rules } as Class, previous, others, mayBeAlone);
    });
  return Math.min(alone, ...withSomeone);
}

test("no more old neighbours meet again than they have to", () => {
  let hadTo = 0;
  for (let i = 0; i < 1500; i++) {
    const task = randomClass(3 + pick(5));
    const rules = { apart: task.rules.apart, together: [] };
    const first = arrange({ ...task, rules: { apart: [], together: [] } });
    const previous = first.ok ? neighbours(first.seats) : [];
    const fewest = fewestRepeats(
      { ...task, rules },
      new PairSet(previous),
      task.students,
      task.students.length % 2 === 1,
    );
    const result = arrange({ ...task, rules, previous });
    const about = JSON.stringify({ ...task, rules, previous });
    expect(result.ok, about).toBe(fewest < Infinity);
    if (!result.ok) continue;
    expect(brokenRules(result.seats, previous).length, about).toBe(fewest);
    if (fewest > 0) hadTo++;
  }
  expect(hadTo).toBeGreaterThan(50);
});

const tableOf = (seat: number) => Math.floor(seat / 2);

type LockedClass = Class & { locked: Map<string, number> };

/** Tries every seat for everyone. Slow, but so simple that it can be trusted, also with locked seats. */
function canBeSeated(
  task: LockedClass,
  seats: (string | null)[],
  left: readonly string[],
): boolean {
  const [first, ...rest] = left;
  if (first !== undefined) {
    return seats.some(
      (taken, seat) => taken === null && canBeSeated(task, seats.toSpliced(seat, 1, first), rest),
    );
  }
  const inUse = new Set(seats.flatMap((student, seat) => (student ? [tableOf(seat)] : []))).size;
  const lockedTables = new Set([...task.locked.values()].map(tableOf)).size;
  return (
    inUse <= Math.max(Math.ceil(task.students.length / 2), lockedTables) &&
    brokenRules(seats, task.rules.apart).length === 0 &&
    splitPairs(seats, task.rules.together).length === 0
  );
}

test("is just as right when some students keep their seats", () => {
  const answers = { yes: 0, no: 0 };
  for (let i = 0; i < 800; i++) {
    const task = randomClass(2 + pick(4));
    const spots = Array.from({ length: task.tables * 2 }, (_, seat) => seat);
    const locked = new Map<string, number>();
    for (const student of task.students) {
      if (Math.random() < 0.5) locked.set(student, spots.splice(pick(spots.length), 1)[0]!);
    }
    const result = arrange({ ...task, locked });
    const about = JSON.stringify({ ...task, locked: [...locked] });

    const start: (string | null)[] = Array(task.tables * 2).fill(null);
    for (const [student, seat] of locked) start[seat] = student;
    const free = task.students.filter((student) => !locked.has(student));
    expect(result.ok, about).toBe(canBeSeated({ ...task, locked }, start, free));
    answers[result.ok ? "yes" : "no"]++;
    if (!result.ok) continue;
    for (const [student, seat] of locked) expect(result.seats[seat], about).toBe(student);
    expect(brokenRules(result.seats, task.rules.apart), about).toEqual([]);
    expect(splitPairs(result.seats, task.rules.together), about).toEqual([]);
    expect(result.seats.filter((student) => student).toSorted(), about).toEqual(
      task.students.toSorted(),
    );
  }
  expect(answers.yes).toBeGreaterThan(100);
  expect(answers.no).toBeGreaterThan(100);
});

test("a whole class gets as few old neighbours every time, not only when lucky", () => {
  let hadTo = 0;
  for (let i = 0; i < 150; i++) {
    const students = Array.from({ length: 14 }, (_, s) => `s${s}`);
    const everyPair = students.flatMap((a, s) => students.slice(s + 1).map((b): Pair => [a, b]));
    const previous = students.flatMap((a, s): Pair[] => (s % 2 ? [] : [[a, students[s + 1]!]]));
    // Most pairs are forbidden, but the old neighbours never are, so there is always a way.
    const old = new PairSet(previous);
    const apart = everyPair.filter(([a, b]) => !old.has(a, b) && Math.random() < 0.82);
    const repeats = Array.from({ length: 12 }, () => {
      const result = arrange({ students, tables: 7, rules: { apart, together: [] }, previous });
      return result.ok ? brokenRules(result.seats, previous).length : -1;
    });
    const about = JSON.stringify({ apart, repeats });
    expect(new Set(repeats).size, about).toBe(1);
    if (repeats[0]! > 0) hadTo++;
  }
  expect(hadTo).toBeGreaterThan(50);
});

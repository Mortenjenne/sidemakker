import { expect, test } from "vitest";
import { arrange } from "./arrange";
import { brokenRules, neighbours, PairSet, splitPairs, type Pair } from "./pairs";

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

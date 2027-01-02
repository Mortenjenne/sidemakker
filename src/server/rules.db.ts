import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { afterAll, beforeAll, expect, test } from "vitest";
import { freshDatabase } from "../../scripts/fresh-database.mjs";
import type { Pair } from "../seating/pairs";
import { createClass } from "./classes";
import type { TeacherId } from "./login";
import { newTeacher } from "./new-teacher";
import { loadPeople, loadPlanner, saveDraft, type Seats } from "./planner";
import { publish } from "./publish";
import { loadPublishedPlan } from "./published-plan";
import { addRule, removeRule } from "./rules";

let sql: postgres.Sql;
let queries = 0;
let me: TeacherId;
let colleague: TeacherId;

beforeAll(async () => {
  const url = await freshDatabase("sidemakker_rules_test");
  sql = postgres(url, { debug: () => void queries++, onnotice: () => {} });
  me = await newTeacher(sql, "laerer@example.com");
  colleague = await newTeacher(sql, "kollega@example.com");
});
afterAll(() => sql.end());

async function newClass(size = 6) {
  const names = Array.from({ length: size }, (_, i) => `Elev${i}`);
  const made = await createClass(sql, me, { name: `Ask ${randomUUID()}`, students: names });
  if (made === "taken") throw new Error("The name was free");
  const { students } = (await loadPeople(sql, me, made))!;
  const ids = names.map((name) => students.find((student) => student.name === name)!.id);
  return { classId: made, ids: ids as [string, string, string, string, string, string] };
}

/** A whole plan, from who sits in the first seats. */
const in24 = (first: Seats) => Array.from({ length: 24 }, (_, i) => first[i] ?? null);
const rulesOf = async (classId: number) => (await loadPeople(sql, me, classId))!.rules;
const sorted = (pairs: readonly Pair[]) => pairs.map((pair) => pair.toSorted()).toSorted();

test("a rule is there on both tabs, whoever is named first, and adding it again changes nothing", async () => {
  const { classId, ids } = await newClass();
  const [a, b, c, d] = ids;
  expect(await addRule(sql, me, { classId, kind: "apart", pair: [a, b] })).toBe(true);
  expect(await addRule(sql, me, { classId, kind: "apart", pair: [b, a] })).toBe(true);
  expect(await addRule(sql, me, { classId, kind: "together", pair: [d, c] })).toBe(true);
  expect(await addRule(sql, me, { classId, kind: "together", pair: [c, d] })).toBe(true);
  for (const { rules } of [
    await loadPeople(sql, me, classId),
    await loadPlanner(sql, me, classId),
  ].map((loaded) => loaded!)) {
    expect(sorted(rules.apart)).toEqual(sorted([[a, b]]));
    expect(sorted(rules.together)).toEqual(sorted([[c, d]]));
  }
});

test("a rule that can't stand next to another is refused, and the answer says why", async () => {
  const { classId, ids } = await newClass();
  const [a, b, c, d, e] = ids;
  await addRule(sql, me, { classId, kind: "apart", pair: [a, b] });
  await addRule(sql, me, { classId, kind: "together", pair: [c, d] });
  const before = await rulesOf(classId);
  const refused = [
    ["same", "apart", [a, a]],
    ["opposite", "together", [b, a]],
    ["opposite", "apart", [d, c]],
    ["partner", "together", [e, c]],
  ] as const;
  for (const [why, kind, pair] of refused) {
    expect(await addRule(sql, me, { classId, kind, pair }), why).toBe(why);
  }
  expect(await rulesOf(classId)).toEqual(before);
});

test("two windows at once can't give anyone two partners, or put a pair on both lists", async () => {
  const { classId, ids } = await newClass();
  const [a, b, c, d, e, f] = ids;
  const partners = [b, c, d, e, f].map((mate) =>
    addRule(sql, me, { classId, kind: "together", pair: [a, mate] }),
  );
  const answers = await Promise.all(partners);
  expect(answers.filter((answer) => answer === true)).toHaveLength(1);
  expect((await rulesOf(classId)).together).toHaveLength(1);

  const other = await newClass();
  const pair = [other.ids[0], other.ids[1]] as const;
  const both = (["apart", "together"] as const).map((kind) =>
    addRule(sql, me, { classId: other.classId, kind, pair }),
  );
  expect((await Promise.all(both)).toSorted()).toEqual(["opposite", true]);
});

test("a removed rule is gone, and nothing else is. Removing it again changes nothing", async () => {
  const { classId, ids } = await newClass();
  const [a, b, c] = ids;
  await addRule(sql, me, { classId, kind: "apart", pair: [a, b] });
  await addRule(sql, me, { classId, kind: "apart", pair: [a, c] });
  // A window that is out of date doesn't remove the opposite rule.
  expect(await removeRule(sql, me, { classId, kind: "together", pair: [a, b] })).toBe(true);
  expect((await rulesOf(classId)).apart).toHaveLength(2);
  for (let i = 0; i < 2; i++) {
    expect(await removeRule(sql, me, { classId, kind: "apart", pair: [b, a] })).toBe(true);
    expect(sorted((await rulesOf(classId)).apart)).toEqual(sorted([[a, c]]));
  }
});

test("a student from another class can't be in a rule, and neither can an id that is written differently", async () => {
  const { classId, ids } = await newClass();
  const other = await newClass();
  const strangers = [other.ids[0], randomUUID(), ids[1].toUpperCase()];
  // Some ids have no letters in them, and then they are the same.
  for (const stranger of strangers.filter((id) => id !== ids[1])) {
    for (const pair of [[ids[0], stranger] as const, [stranger, ids[0]] as const]) {
      expect(await addRule(sql, me, { classId, kind: "together", pair })).toBe(null);
    }
  }
  expect(await rulesOf(classId)).toEqual({ apart: [], together: [] });
});

test("a colleague can neither see, add nor remove my rules", async () => {
  const { classId, ids } = await newClass();
  const rule = { classId, kind: "apart", pair: [ids[0], ids[1]] } as const;
  await addRule(sql, me, rule);
  const before = await rulesOf(classId);
  expect(await loadPeople(sql, colleague, classId)).toBe(null);
  expect(await addRule(sql, colleague, { ...rule, pair: [ids[2], ids[3]] })).toBe(null);
  expect(await removeRule(sql, colleague, rule)).toBe(null);
  expect(await rulesOf(classId)).toEqual(before);
});

test("what the students see is the same before and after, and so is whether it is the newest", async () => {
  const { classId, ids } = await newClass();
  const seats = Array.from({ length: 24 }, (_, i) => ids[i] ?? null);
  const code = (await publish(sql, me, {
    classId,
    seats,
    locked: [],
    randomized: null,
    turn: { page: randomUUID(), number: 1 },
  }))!;
  const before = await loadPublishedPlan(sql, code);
  await addRule(sql, me, { classId, kind: "apart", pair: [ids[0], ids[1]] });
  expect(await loadPublishedPlan(sql, code)).toEqual(before);
  const planner = (await loadPlanner(sql, me, classId))!;
  // The old plan breaks the new rule, but nobody is moved.
  expect(planner.seats).toEqual(seats);
  // A plan that is "old" because of a rule would tell those who watch that there is a new one.
  expect(planner.published).toEqual({ code, isNewest: true });
});

test("the tab takes one query, and a change the same number with 2 or 30 students", async () => {
  const counts = [];
  for (const size of [2, 30]) {
    const { classId, ids } = await newClass(size);
    for (let i = 2; i < size; i++) {
      await addRule(sql, me, { classId, kind: "apart", pair: [ids[0], ids[i]!] });
    }
    queries = 0;
    await loadPeople(sql, me, classId);
    expect(queries).toBe(1);
    await addRule(sql, me, { classId, kind: "apart", pair: [ids[0], ids[1]] });
    await removeRule(sql, me, { classId, kind: "apart", pair: [ids[0], ids[1]] });
    counts.push(queries);
  }
  expect(counts[0]).toBe(counts[1]);
});

test("a window from before a rule can't save or publish a new plan that breaks it", async () => {
  const { classId, ids } = await newClass();
  const [a, b, c, d, e, f] = ids;
  let number = 0;
  const page = randomUUID();
  const plan = (first: Seats, chance = first) => ({
    classId,
    seats: in24(first),
    locked: [],
    randomized: in24(chance),
    turn: { page, number: ++number },
  });
  const old = [a, b, c, null, d, e];
  expect(await saveDraft(sql, me, plan(old))).toBe(true);
  await addRule(sql, me, { classId, kind: "apart", pair: [a, b] });
  await addRule(sql, me, { classId, kind: "together", pair: [c, d] });

  const broken = [
    [b, a, c, d, e, f],
    [a, e, b, f, c, null, d],
  ];
  for (const seats of broken) {
    expect(await saveDraft(sql, me, plan(seats))).toBe(false);
    expect(await publish(sql, me, plan(seats))).toBe(null);
    // Moving someone by hand afterwards doesn't hide what chance did.
    expect(await saveDraft(sql, me, plan([a, c, e, null, b], seats))).toBe(false);
  }
  // The plan that was there before the rules may stay, and someone who waits breaks nothing.
  expect(await saveDraft(sql, me, plan(old))).toBe(true);
  expect(await saveDraft(sql, me, plan([a, e, b, f, c]))).toBe(true);
  expect(await publish(sql, me, plan([a, e, b, f, d, c]))).not.toBe(null);
});

test("a plan arranged by hand may break a rule, and can be published", async () => {
  const { classId, ids } = await newClass(4);
  const [a, b, c, d] = ids;
  await addRule(sql, me, { classId, kind: "apart", pair: [a, b] });
  await addRule(sql, me, { classId, kind: "together", pair: [c, d] });
  let number = 0;
  const page = randomUUID();
  const byHand = (first: Seats, chance: Seats | null = null) => ({
    classId,
    seats: in24(first),
    locked: [],
    randomized: chance && in24(chance),
    turn: { page, number: ++number },
  });
  const seats = [a, b, c, null, d];
  expect(await saveDraft(sql, me, byHand(seats))).toBe(true);
  expect((await loadPlanner(sql, me, classId))!.seats.slice(0, 5)).toEqual(seats);
  expect(await publish(sql, me, byHand(seats))).not.toBe(null);
  // Also when the plan that chance made hasn't been saved yet, as long as that one is right.
  const chance = [a, null, b, null, c, d];
  expect(await saveDraft(sql, me, byHand([b, a, c, null, d], chance))).toBe(true);

  // Everything else is still looked at.
  const stranger = (await newClass(2)).ids[0];
  expect(await saveDraft(sql, me, byHand([a, b, c, d, stranger]))).toBe(false);
  expect(await saveDraft(sql, me, byHand([a, a, b, c, d]))).toBe(false);
  expect(await saveDraft(sql, me, { ...byHand(seats), seats })).toBe(false);
  expect(await saveDraft(sql, colleague, byHand(seats))).toBe(false);
  expect(await publish(sql, me, byHand([a, b, c]))).toBe(null);
});

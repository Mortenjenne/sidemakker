import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { afterAll, beforeAll, expect, test } from "vitest";
import { freshDatabase } from "../../scripts/fresh-database.mjs";
import { createClass, loadRoster } from "./classes";
import type { TeacherId } from "./login";
import { newTeacher } from "./new-teacher";
import { loadPlanner, saveDraft, type Seats } from "./planner";
import { publish } from "./publish";
import { loadPublishedPlan } from "./published-plan";
import { addStudent, removeStudent, renameStudent, restoreStudent } from "./students";

let sql: postgres.Sql;
let queries = 0;
let me: TeacherId;
let colleague: TeacherId;

beforeAll(async () => {
  const url = await freshDatabase("sidemakker_students_test");
  sql = postgres(url, { debug: () => void queries++, onnotice: () => {} });
  me = await newTeacher(sql, "laerer@example.com");
  colleague = await newTeacher(sql, "kollega@example.com");
});
afterAll(() => sql.end());

const NAMES = ["Alma", "Bo", "Clara", "Emma K", "Emma S"];
let number = 0;
const plan = (classId: number, seats: Seats, locked: string[] = []) => ({
  classId,
  seats,
  locked,
  randomized: null,
  turn: { page: randomUUID(), number: ++number },
});

/** A published class of its own for each test. Bo sits beside Alma, and has two rules. */
async function newClass(names = NAMES) {
  const made = await createClass(sql, me, { name: `Ask ${randomUUID()}`, students: names });
  if (made === "taken") throw new Error("The name was free");
  const { students } = (await loadPlanner(sql, me, made))!;
  const id = (name: string) => students.find((student) => student.name === name)!.id;
  const seats = Array.from({ length: 24 }, (_, i) => students[i]?.id ?? null);
  const code = (await publish(sql, me, plan(made, seats)))!;
  return { classId: made, id, seats, code };
}

async function withRules() {
  const made = await newClass();
  const { classId, id } = made;
  await sql`
    insert into rules (class_id, one, other, kind)
    select ${classId}, least(one, other), greatest(one, other), kind
    from unnest(
      ${[id("Bo"), id("Clara"), id("Clara")]}::uuid[],
      ${[id("Alma"), id("Bo"), id("Alma")]}::uuid[],
      ${["apart", "together", "apart"]}::text[]) as made_up (one, other, kind)`;
  return made;
}

const look = async (classId: number) => (await loadPlanner(sql, me, classId))!;
const pairs = (rules: readonly (readonly [string, string])[]) =>
  rules.map((pair) => pair.toSorted()).toSorted();
const without = (seats: Seats, id: string) => seats.map((seat) => (seat === id ? null : seat));

test("a new student waits for a seat, and everyone else sits where they sat", async () => {
  const { classId, seats } = await newClass();
  const added = await addStudent(sql, me, { classId, name: "Dagny" });
  const after = await look(classId);
  expect(after.seats).toEqual(seats);
  expect(after.students.map(({ name }) => name)).toEqual([
    ...NAMES.slice(0, 3),
    "Dagny",
    ...NAMES.slice(3),
  ]);
  expect(added).toEqual({ id: after.students[3]!.id });
});

test("a student with another name keeps the seat and the rules, and so does everyone else", async () => {
  const { classId, id, seats } = await withRules();
  const before = await look(classId);
  expect(await renameStudent(sql, me, { classId, studentId: id("Bo"), name: "Birk" })).toBe(true);
  const after = await look(classId);
  expect(after.seats).toEqual(seats);
  expect(after.rules).toEqual(before.rules);
  expect(after.students.find((student) => student.id === id("Bo"))?.name).toBe("Birk");
});

test("a removed student leaves an empty chair and no rules", async () => {
  const { classId, id, seats } = await withRules();
  await removeStudent(sql, me, { classId, studentId: id("Bo") });
  const after = await look(classId);
  expect(after.seats).toEqual(without(seats, id("Bo")));
  expect(after.students.map(({ name }) => name)).not.toContain("Bo");
  expect(after.rules.together).toEqual([]);
  expect(pairs(after.rules.apart)).toEqual(pairs([[id("Alma"), id("Clara")]]));
});

test("undo brings back the student, the seat and the rules, also when it is sent twice", async () => {
  const { classId, id } = await withRules();
  const before = await look(classId);
  const removed = (await removeStudent(sql, me, { classId, studentId: id("Bo") }))!;
  for (let i = 0; i < 2; i++) {
    expect(await restoreStudent(sql, me, { classId, ...removed })).toBe(true);
    const after = await look(classId);
    expect(after.students).toEqual(before.students);
    expect(after.seats).toEqual(before.seats);
    expect(pairs(after.rules.apart)).toEqual(pairs(before.rules.apart));
    expect(pairs(after.rules.together)).toEqual(pairs(before.rules.together));
  }
});

test("undo moves nobody: when the seat is taken, the student waits for another", async () => {
  const { classId, id, seats } = await withRules();
  const removed = (await removeStudent(sql, me, { classId, studentId: id("Bo") }))!;
  await removeStudent(sql, me, { classId, studentId: id("Clara") });
  const moved = without(without(seats, id("Bo")), id("Clara"));
  [moved[0], moved[1]] = [null, moved[0]!];
  expect(await saveDraft(sql, me, plan(classId, moved))).toBe(true);
  expect(await restoreStudent(sql, me, { classId, ...removed })).toBe(true);
  const after = await look(classId);
  expect(after.seats).toEqual(moved);
  expect(after.students.map(({ name }) => name)).toContain("Bo");
  // The rule about Clara went with Clara.
  expect(after.rules.together).toEqual([]);
});

test("a lock goes with the student, and the undo brings it back together with the seat", async () => {
  const { classId, id, seats } = await newClass();
  await saveDraft(sql, me, plan(classId, seats, [id("Bo"), id("Clara")]));
  const removed = (await removeStudent(sql, me, { classId, studentId: id("Bo") }))!;
  expect(removed.isLocked).toBe(true);
  expect((await look(classId)).locked).toEqual([id("Clara")]);
  for (let i = 0; i < 2; i++) {
    expect(await restoreStudent(sql, me, { classId, ...removed })).toBe(true);
    expect((await look(classId)).locked).toEqual([id("Bo"), id("Clara")]);
  }
  const alma = (await removeStudent(sql, me, { classId, studentId: id("Alma") }))!;
  await restoreStudent(sql, me, { classId, ...alma });
  expect((await look(classId)).locked).toEqual([id("Bo"), id("Clara")]);
});

test("when a locked student's seat is taken before the undo, the student waits without a lock", async () => {
  const { classId, id, seats } = await newClass();
  await saveDraft(sql, me, plan(classId, seats, [id("Bo")]));
  const removed = (await removeStudent(sql, me, { classId, studentId: id("Bo") }))!;
  const taken = without(seats, id("Bo"));
  [taken[0], taken[1]] = [null, taken[0]!];
  await saveDraft(sql, me, plan(classId, taken, [id("Clara")]));
  expect(await restoreStudent(sql, me, { classId, ...removed })).toBe(true);
  expect((await look(classId)).seats).toEqual(taken);
  const [draft] = await sql`select locked from drafts where class_id = ${classId}`;
  expect(draft?.["locked"]).toEqual([id("Clara")]);
});

test("undo can't bring in anything from another class", async () => {
  const { classId, id, seats } = await newClass();
  const other = await newClass();
  const stranger = {
    student: { id: other.id("Bo"), name: "Birk" },
    place: 10,
    isLocked: true,
    apart: [id("Alma")],
    together: [],
  };
  expect(await restoreStudent(sql, me, { classId, ...stranger })).toBe(null);
  const fresh = {
    ...stranger,
    student: { id: randomUUID(), name: "Birk" },
    apart: [other.id("Alma")],
  };
  expect(await restoreStudent(sql, me, { classId, ...fresh, place: 999 })).toBe(true);
  const after = await look(classId);
  expect(after.rules.apart).toEqual([]);
  expect(after.seats).toEqual(seats);
  expect(after.locked).toEqual([]);
});

test("a name that is in the class already is refused, also for undo and for two at once", async () => {
  const { classId, id } = await newClass();
  for (const name of ["Alma", "alma", "Emma", "Alma K"]) {
    expect(await addStudent(sql, me, { classId, name }), name).toBe("alike");
    expect(await renameStudent(sql, me, { classId, studentId: id("Bo"), name }), name).toBe(
      "alike",
    );
  }
  // Their own old name is not in the way.
  expect(await renameStudent(sql, me, { classId, studentId: id("Alma"), name: "Alma K" })).toBe(
    true,
  );

  const removed = (await removeStudent(sql, me, { classId, studentId: id("Bo") }))!;
  const tries = [1, 2, 3].map(() => addStudent(sql, me, { classId, name: "Bo" }));
  expect((await Promise.all(tries)).filter((answer) => answer === "alike")).toHaveLength(2);
  expect(await restoreStudent(sql, me, { classId, ...removed })).toBe("alike");
});

test("a class is full at 100 students", async () => {
  const { classId, id } = await newClass([
    "Bo",
    ...Array.from({ length: 99 }, (_, i) => `Elev${i}`),
  ]);
  expect(await addStudent(sql, me, { classId, name: "Alma" })).toBe("full");
  expect(await renameStudent(sql, me, { classId, studentId: id("Bo"), name: "Alma" })).toBe(true);
  const removed = (await removeStudent(sql, me, { classId, studentId: id("Bo") }))!;
  await addStudent(sql, me, { classId, name: "Clara" });
  expect(await restoreStudent(sql, me, { classId, ...removed })).toBe("full");
});

test("students see the published plan until it is published again, and the teacher is told", async () => {
  const { classId, id, code } = await newClass();
  const before = await loadPublishedPlan(sql, code);
  const state = async () => [
    (await loadRoster(sql, me, classId))?.published,
    (await look(classId)).published?.isNewest ? "newest" : "old",
  ];
  expect(await state()).toEqual(["newest", "newest"]);
  const changes = [
    () => renameStudent(sql, me, { classId, studentId: id("Bo"), name: "Birk" }),
    () => removeStudent(sql, me, { classId, studentId: id("Alma") }),
  ];
  for (const change of changes) {
    await change();
    expect(await loadPublishedPlan(sql, code)).toEqual(before);
    expect(await state()).toEqual(["old", "old"]);
    await publish(sql, me, plan(classId, (await look(classId)).seats));
    expect(await state()).toEqual(["newest", "newest"]);
    await sql`update published set plan = ${sql.json(before as never)} where code = ${code}`;
  }
  await addStudent(sql, me, { classId, name: "Dagny" });
  expect(await state()).toEqual(["old", "old"]);
});

test("a page that was open before a change can't bring anyone back or leave anyone out", async () => {
  const { classId, id, seats, code } = await newClass();
  await removeStudent(sql, me, { classId, studentId: id("Bo") });
  expect(await saveDraft(sql, me, plan(classId, seats))).toBe(false);
  const left = without(seats, id("Bo"));
  await addStudent(sql, me, { classId, name: "Dagny" });
  const before = await loadPublishedPlan(sql, code);
  expect(await publish(sql, me, plan(classId, left))).toBe(null);
  expect(await loadPublishedPlan(sql, code)).toEqual(before);
  expect((await look(classId)).seats).toEqual(left);
});

test("publishing waits for a student who is being added, and then says no", async () => {
  const { classId, seats, code } = await newClass();
  const before = await loadPublishedPlan(sql, code);
  let publishing: Promise<string | null> | undefined;
  await sql.begin(async (tx) => {
    await tx`select from classes where id = ${classId} for no key update`;
    await tx`insert into students (class_id, name) values (${classId}, 'Dagny')`;
    publishing = publish(sql, me, plan(classId, seats.toReversed()));
    await new Promise((resolve) => setTimeout(resolve, 300));
  });
  expect(await publishing).toBe(null);
  expect(await loadPublishedPlan(sql, code)).toEqual(before);
});

test("a student who comes back without a seat makes the published plan an old one", async () => {
  const { classId, id, seats } = await newClass();
  const removed = (await removeStudent(sql, me, { classId, studentId: id("Bo") }))!;
  const taken = without(seats, id("Bo")).toSorted(
    (a, b) => Number(a === null) - Number(b === null),
  );
  expect(await publish(sql, me, plan(classId, taken))).not.toBe(null);
  expect((await loadRoster(sql, me, classId))?.published).toBe("newest");
  expect(await restoreStudent(sql, me, { classId, ...removed })).toBe(true);
  expect((await look(classId)).seats).toEqual(taken);
  expect((await loadRoster(sql, me, classId))?.published).toBe("old");
});

test("undo never gives anyone a second partner", async () => {
  const { classId, id } = await withRules();
  const removed = (await removeStudent(sql, me, { classId, studentId: id("Bo") }))!;
  await sql`insert into rules (class_id, one, other, kind) values (
    ${classId}, least(${id("Clara")}::uuid, ${id("Emma K")}::uuid),
    greatest(${id("Clara")}::uuid, ${id("Emma K")}::uuid), 'together')`;
  expect(await restoreStudent(sql, me, { classId, ...removed })).toBe(true);
  const { together, apart } = (await look(classId)).rules;
  expect(pairs(together)).toEqual(pairs([[id("Clara"), id("Emma K")]]));
  expect(apart).toHaveLength(2);
});

test("a plan that was saved while someone was removed opens with an empty chair", async () => {
  const { classId, id, seats } = await newClass();
  // As if the save had counted the students just before.
  await removeStudent(sql, me, { classId, studentId: id("Bo") });
  await sql`update drafts set seats = ${seats}::uuid[] where class_id = ${classId}`;
  expect((await look(classId)).seats).toEqual(without(seats, id("Bo")));
});

test("a colleague can't change my class, and neither can a student of another class be changed", async () => {
  const { classId, id } = await withRules();
  const other = await newClass();
  const before = await look(classId);
  const removed = {
    student: { id: randomUUID(), name: "Liv" },
    place: 9,
    isLocked: false,
    apart: [],
    together: [],
  };
  expect(await addStudent(sql, colleague, { classId, name: "Liv" })).toBe(null);
  expect(await renameStudent(sql, colleague, { classId, studentId: id("Bo"), name: "Liv" })).toBe(
    null,
  );
  expect(await removeStudent(sql, colleague, { classId, studentId: id("Bo") })).toBe(null);
  expect(await restoreStudent(sql, colleague, { classId, ...removed })).toBe(null);
  const studentId = other.id("Bo");
  expect(await renameStudent(sql, me, { classId, studentId, name: "Liv" })).toBe(null);
  expect(await removeStudent(sql, me, { classId, studentId })).toBe(null);
  expect(await look(classId)).toEqual(before);
  expect((await look(other.classId)).students).toHaveLength(5);
});

test("a change takes the same number of queries with 3 or 30 students", async () => {
  const counts = [];
  for (const size of [3, 30]) {
    const names = ["Bo", "Alma", ...Array.from({ length: size - 2 }, (_, i) => `Elev${i}`)];
    const { classId, id } = await newClass(names);
    queries = 0;
    await addStudent(sql, me, { classId, name: "Liv" });
    await renameStudent(sql, me, { classId, studentId: id("Alma"), name: "Ida" });
    const removed = (await removeStudent(sql, me, { classId, studentId: id("Bo") }))!;
    await restoreStudent(sql, me, { classId, ...removed });
    counts.push(queries);
  }
  expect(counts[0]).toBe(counts[1]);
});

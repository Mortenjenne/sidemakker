import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { afterAll, beforeAll, expect, test } from "vitest";
import { freshDatabase } from "../../scripts/fresh-database.mjs";
import type { TeacherId } from "./login";
import { newTeacher } from "./new-teacher";
import { loadPlanner, saveDraft, type Seats } from "./planner";
import { lockRoom } from "./room";

let sql: postgres.Sql;
let url: string;
let queries = 0;
let me: TeacherId;
let colleague: TeacherId;

beforeAll(async () => {
  url = await freshDatabase("sidemakker_planner_test");
  sql = postgres(url, { debug: () => void queries++, onnotice: () => {} });
  me = await newTeacher(sql, "laerer@example.com");
  colleague = await newTeacher(sql, "kollega@example.com");
});
afterAll(() => sql.end());

/** A class of its own for each test, with names s1, s2 and so on. */
async function newClass(size: number) {
  const [row] = await sql<{ id: number }[]>`
    insert into classes (name, room_id, teacher_id)
    select 'Test', min(id), ${me}::int from rooms returning id`;
  const students = await sql<{ id: string }[]>`
    insert into students (class_id, name)
    select ${row!.id}, 's' || i from generate_series(1, ${size}::int) i returning id`;
  return { id: row!.id, students: students.map(({ id }) => id) };
}

/** How many queries it takes to open the page of a class of this size. */
async function queriesToOpen(size: number) {
  const { id, students } = await newClass(size);
  await save(id, seat(students.slice(0, 24)));
  queries = 0;
  expect((await loadPlanner(sql, me, id))?.students).toHaveLength(size);
  return queries;
}

const page = randomUUID();
let number = 0;
const save = (classId: number, seats: Seats, turn = { page, number: ++number }) =>
  saveDraft(sql, me, { classId, seats, locked: [], randomized: seats, turn });

const seat = (students: string[]) =>
  Array.from({ length: 24 }, (_, i): string | null => students[i] ?? null);

test("the made-up class is ready to use after the migrations", async () => {
  const planner = await loadPlanner(sql, me, 1);
  expect(planner?.students).toHaveLength(24);
  expect(planner?.students.map(({ name }) => name).slice(-3)).toEqual(["Ægir", "Øyvind", "Åse"]);
  expect(planner?.tables).toHaveLength(12);
  expect(planner?.room).toEqual({ width: 800, depth: 800 });
  expect(planner?.rules.apart).toHaveLength(3);
  expect(planner?.rules.together).toHaveLength(1);
  expect(planner?.seats).toEqual([]);
});

test("a saved plan is read back exactly as it was, and the newest one wins", async () => {
  const { id, students } = await newClass(5);
  const first = seat(students);
  const second = [null, ...first.slice(0, 23)];
  expect(await save(id, first)).toBe(true);
  expect((await loadPlanner(sql, me, id))?.seats).toEqual(first);
  expect(await save(id, second)).toBe(true);
  expect((await loadPlanner(sql, me, id))?.seats).toEqual(second);
});

test("a plan that is saved while a student is being removed can't bring them back", async () => {
  const { id, students } = await newClass(3);
  const gone = students[1]!;
  const seats = seat(students);
  await save(id, seats);
  const window = postgres(url, { max: 1, onnotice: () => {} });
  const [{ pid }] = await window<[{ pid: number }]>`select pg_backend_pid() as pid`;
  const isWaiting = async () =>
    (await sql`select from pg_stat_activity where pid = ${pid} and wait_event_type = 'Lock'`)
      .length === 1;
  let saving: Promise<boolean> | undefined;
  await sql.begin(async (tx) => {
    // As when a student is removed: the class, its room, and then the student.
    await tx`select from classes where id = ${id} for no key update`;
    expect(await lockRoom(tx, me, id)).toBeDefined();
    const turn = { page, number: ++number };
    const plan = { classId: id, seats, locked: [gone], randomized: null, turn };
    saving = saveDraft(window, me, plan);
    await expect.poll(isWaiting).toBe(true);
    await tx`delete from students where id = ${gone}`;
    await tx`update drafts set seats = array_replace(seats, ${gone}::uuid, null)
      where class_id = ${id}`;
  });
  expect(await saving).toBe(false);
  await window.end();
  const [draft] = await sql`select seats, locked from drafts where class_id = ${id}`;
  expect(draft).toEqual({ seats: seats.with(1, null), locked: [] });
});

test("a plan that can't be right is refused, and the old one is kept", async () => {
  const { id, students } = await newClass(4);
  const stranger = (await newClass(1)).students[0]!;
  const good = seat(students);
  await save(id, good);

  expect(await save(id, seat([...students, stranger]))).toBe(false);
  expect(await save(id, seat([...students, students[0]!]))).toBe(false);
  expect(await save(id, good.slice(0, 22))).toBe(false);
  expect(await save(id, [...good, null, null])).toBe(false);
  expect(await save(999_999, good)).toBe(false);
  await expect(save(id, seat(["not a student"]))).rejects.toThrow("uuid");
  expect((await loadPlanner(sql, me, id))?.seats).toEqual(good);
});

test("locks are saved with the plan, and alone they don't make it a newer one", async () => {
  const { id, students } = await newClass(4);
  const [first, second] = students as [string, string];
  const seats = seat(students);
  const lock = (locked: string[]) =>
    saveDraft(sql, me, {
      classId: id,
      seats,
      locked,
      randomized: null,
      turn: { page, number: ++number },
    });
  const savedAt = async () =>
    (
      await sql<{ at: string }[]>`select saved_at::text as at from drafts where class_id = ${id}`
    )[0];
  await save(id, seats);
  const before = await savedAt();
  expect((await loadPlanner(sql, me, id))?.locked).toEqual([]);
  expect(await lock([second, first])).toBe(true);
  expect((await loadPlanner(sql, me, id))?.locked).toEqual([first, second]);
  expect(await savedAt()).toEqual(before);
  expect(await lock([second])).toBe(true);
  expect((await loadPlanner(sql, me, id))?.locked).toEqual([second]);
  // Someone without a seat can't keep it.
  expect(await lock([(await newClass(1)).students[0]!])).toBe(false);
  expect((await loadPlanner(sql, me, id))?.locked).toEqual([second]);
});

test("the version before this one can save a plan, and a lock without a seat is not shown", async () => {
  const { id, students } = await newClass(2);
  const [first, second] = students as [string, string];
  const saveAsBefore = (seats: Seats) => sql`
    insert into drafts (class_id, seats, page, number)
    values (${id}, ${seats}::uuid[], ${page}, ${++number})
    on conflict (class_id) do update set seats = excluded.seats, number = excluded.number`;
  await saveAsBefore(seat(students));
  expect((await loadPlanner(sql, me, id))?.locked).toEqual([]);
  await sql`update drafts set locked = ${students}::uuid[] where class_id = ${id}`;
  await saveAsBefore(seat([second]));
  const planner = await loadPlanner(sql, me, id);
  expect(planner?.locked).toEqual([second]);
  expect(planner?.locked).not.toContain(first);
});

test("a save that was held up on the way doesn't replace a newer one from the same page", async () => {
  const { id, students } = await newClass(3);
  const older = seat(students);
  const newer = older.toReversed();
  expect(await save(id, newer, { page, number: 8 })).toBe(true);
  expect(await save(id, older, { page, number: 7 })).toBe(false);
  expect((await loadPlanner(sql, me, id))?.seats).toEqual(newer);
  // Another page starts counting for itself, and the last one to save wins.
  expect(await save(id, older, { page: randomUUID(), number: 1 })).toBe(true);
  expect((await loadPlanner(sql, me, id))?.seats).toEqual(older);
});

test("a class with 2 students and one with 30 use the same two queries", async () => {
  expect(await queriesToOpen(2)).toBe(2);
  expect(await queriesToOpen(30)).toBe(2);
});

test("a colleague can neither open nor change my class, and it looks as if it isn't there", async () => {
  const { id, students } = await newClass(4);
  const mine = seat(students);
  await save(id, mine);
  expect(await loadPlanner(sql, colleague, id)).toBe(null);
  const turn = { page: randomUUID(), number: 1 };
  expect(
    await saveDraft(sql, colleague, {
      classId: id,
      seats: mine.toReversed(),
      locked: [],
      randomized: null,
      turn,
    }),
  ).toBe(false);
  expect((await loadPlanner(sql, me, id))?.seats).toEqual(mine);
});

test("without a number I get my own first class, and someone without classes gets none", async () => {
  expect((await loadPlanner(sql, me, null))?.classId).toBe(1);
  expect(await loadPlanner(sql, colleague, null)).toBe(null);
});

test("a class without an owner is shown to nobody", async () => {
  const { id } = await newClass(2);
  await sql`update classes set teacher_id = null where id = ${id}`;
  for (const teacher of [me, colleague]) expect(await loadPlanner(sql, teacher, id)).toBe(null);
});

test("a class that doesn't exist is no class", async () => {
  expect(await loadPlanner(sql, me, 999_999)).toBe(null);
});

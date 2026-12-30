import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { afterAll, beforeAll, expect, test } from "vitest";
import { freshDatabase } from "../../scripts/fresh-database.mjs";
import { loadPlanner, saveDraft, type Seats } from "./planner";

let sql: postgres.Sql;
let queries = 0;

beforeAll(async () => {
  const url = await freshDatabase("sidemakker_planner_test");
  sql = postgres(url, { debug: () => void queries++, onnotice: () => {} });
});
afterAll(() => sql.end());

/** A class of its own for each test, with names s1, s2 and so on. */
async function newClass(size: number) {
  const [row] = await sql<{ id: number }[]>`
    insert into classes (name, room_id) select 'Test', min(id) from rooms returning id`;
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
  expect((await loadPlanner(sql, id))?.students).toHaveLength(size);
  return queries;
}

const page = randomUUID();
let number = 0;
const save = (classId: number, seats: Seats, turn = { page, number: ++number }) =>
  saveDraft(sql, { classId, seats, turn });

const seat = (students: string[]) =>
  Array.from({ length: 24 }, (_, i): string | null => students[i] ?? null);

test("the made-up class is ready to use after the migrations", async () => {
  const planner = await loadPlanner(sql, 1);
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
  expect((await loadPlanner(sql, id))?.seats).toEqual(first);
  expect(await save(id, second)).toBe(true);
  expect((await loadPlanner(sql, id))?.seats).toEqual(second);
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
  expect((await loadPlanner(sql, id))?.seats).toEqual(good);
});

test("a save that was held up on the way doesn't replace a newer one from the same page", async () => {
  const { id, students } = await newClass(3);
  const older = seat(students);
  const newer = older.toReversed();
  expect(await save(id, newer, { page, number: 8 })).toBe(true);
  expect(await save(id, older, { page, number: 7 })).toBe(false);
  expect((await loadPlanner(sql, id))?.seats).toEqual(newer);
  // Another page starts counting for itself, and the last one to save wins.
  expect(await save(id, older, { page: randomUUID(), number: 1 })).toBe(true);
  expect((await loadPlanner(sql, id))?.seats).toEqual(older);
});

test("a class with 2 students and one with 30 use the same three queries", async () => {
  expect(await queriesToOpen(2)).toBe(3);
  expect(await queriesToOpen(30)).toBe(3);
});

test("a class that doesn't exist is no class", async () => {
  expect(await loadPlanner(sql, 999_999)).toBe(null);
});

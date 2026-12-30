import postgres from "postgres";
import { afterAll, beforeAll, expect, test } from "vitest";
import { freshDatabase } from "../../scripts/fresh-database.mjs";
import { loadPlanner, saveDraft } from "./planner";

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
  await saveDraft(sql, id, seat(students.slice(0, 24)));
  queries = 0;
  expect((await loadPlanner(sql, id))?.students).toHaveLength(size);
  return queries;
}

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
  expect(await saveDraft(sql, id, first)).toBe(true);
  expect((await loadPlanner(sql, id))?.seats).toEqual(first);
  expect(await saveDraft(sql, id, second)).toBe(true);
  expect((await loadPlanner(sql, id))?.seats).toEqual(second);
});

test("a plan that can't be right is refused, and the old one is kept", async () => {
  const { id, students } = await newClass(4);
  const stranger = (await newClass(1)).students[0]!;
  const good = seat(students);
  await saveDraft(sql, id, good);

  expect(await saveDraft(sql, id, seat([...students, stranger]))).toBe(false);
  expect(await saveDraft(sql, id, seat([...students, students[0]!]))).toBe(false);
  expect(await saveDraft(sql, id, good.slice(0, 22))).toBe(false);
  expect(await saveDraft(sql, id, [...good, null, null])).toBe(false);
  expect(await saveDraft(sql, 999_999, good)).toBe(false);
  await expect(saveDraft(sql, id, seat(["not a student"]))).rejects.toThrow("uuid");
  expect((await loadPlanner(sql, id))?.seats).toEqual(good);
});

test("a class with 2 students and one with 30 use the same three queries", async () => {
  expect(await queriesToOpen(2)).toBe(3);
  expect(await queriesToOpen(30)).toBe(3);
});

test("a class that doesn't exist is no class", async () => {
  expect(await loadPlanner(sql, 999_999)).toBe(null);
});

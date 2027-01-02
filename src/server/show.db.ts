import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { afterAll, beforeAll, expect, test } from "vitest";
import { freshDatabase } from "../../scripts/fresh-database.mjs";
import type { TeacherId } from "./login";
import { newTeacher } from "./new-teacher";
import { loadPlanner, saveDraft, type Seats } from "./planner";
import { loadShow, loadShowTab } from "./show";

let sql: postgres.Sql;
let queries = 0;
let me: TeacherId;
let colleague: TeacherId;

beforeAll(async () => {
  const url = await freshDatabase("sidemakker_show_test");
  sql = postgres(url, { debug: () => void queries++, onnotice: () => {} });
  me = await newTeacher(sql, "laerer@example.com");
  colleague = await newTeacher(sql, "kollega@example.com");
});
afterAll(() => sql.end());

/** A class of its own for each test, with these students. */
async function newClass(names: string[]) {
  const [row] = await sql<{ id: number }[]>`
    insert into classes (name, room_id, teacher_id)
    select ${`Elm ${randomUUID().slice(0, 8)}`}, min(id), ${me}::int from rooms returning id`;
  const ids: string[] = [];
  for (const name of names) {
    const [student] = await sql<{ id: string }[]>`
      insert into students (class_id, name) values (${row!.id}, ${name}) returning id`;
    ids.push(student!.id);
  }
  return { classId: row!.id, ids };
}

const save = (classId: number, seats: Seats, locked: string[] = []) =>
  saveDraft(sql, me, {
    classId,
    seats,
    locked,
    randomized: null,
    turn: { page: randomUUID(), number: 1 },
  });
const inFirstSeats = (ids: (string | null)[]): Seats =>
  Array.from({ length: 24 }, (_, i) => ids[i] ?? null);

test("the show gets the class's name, the room, the tables and a name at each seat", async () => {
  const { classId, ids } = await newClass(["Alma", "Noah", "Bo"]);
  await save(classId, inFirstSeats([ids[0]!, ids[1]!, null, ids[2]!]));
  const show = (await loadShow(sql, me, classId))!;
  expect(show.name).toMatch(/^Elm /);
  const { room, tables } = show.plan!;
  expect(room).toEqual({ width: 800, depth: 800 });
  const { tables: inPlanner } = (await loadPlanner(sql, me, classId))!;
  expect(tables.map(({ x, y }) => ({ x, y }))).toEqual(inPlanner.map(({ x, y }) => ({ x, y })));
  expect(tables.slice(0, 3).map(({ names }) => names)).toEqual([
    ["Alma", "Noah"],
    [null, "Bo"],
    [null, null],
  ]);
});

test("nothing about rules, locks or how the plan was made is in it", async () => {
  const names = ["Alma", "Noah", "Ida", "Bo"];
  const { classId, ids } = await newClass(names);
  const seats = inFirstSeats(ids);
  await save(classId, seats);
  const before = await loadShow(sql, me, classId);
  const [one, other] = [ids[0]!, ids[2]!].toSorted();
  await sql`insert into rules (class_id, one, other, kind)
    values (${classId}, ${one!}, ${other!}, 'apart')`;
  await save(classId, seats, [ids[1]!, ids[3]!]);
  expect(await loadShow(sql, me, classId)).toEqual(before);
  // And it isn't there under another name either.
  expect(Object.keys(before!).toSorted()).toEqual(["name", "plan"]);
  expect(Object.keys(before!.plan!).toSorted()).toEqual(["room", "tables"]);
  for (const table of before!.plan!.tables)
    expect(["names", "x", "y"]).toEqual(Object.keys(table).toSorted());
  for (const id of ids) expect(JSON.stringify(before)).not.toContain(id);
});

test("a plan that isn't ready gives the same answer, whatever is missing", async () => {
  const withoutPlan = await newClass(["Alma", "Noah"]);
  const waits = await newClass(["Alma", "Noah"]);
  await save(waits.classId, inFirstSeats([waits.ids[0]!]));
  const empty = await newClass([]);
  await save(empty.classId, inFirstSeats([]));
  const late = await newClass(["Alma"]);
  await save(late.classId, inFirstSeats(late.ids));
  await sql`insert into students (class_id, name) values (${late.classId}, 'Ny')`;
  for (const { classId } of [withoutPlan, waits, empty, late]) {
    expect(await loadShow(sql, me, classId)).toEqual({
      name: expect.stringMatching(/^Elm /),
      plan: null,
    });
    expect((await loadShowTab(sql, me, classId))!.isReady).toBe(false);
  }
});

test("a class that is somebody else's looks like one that doesn't exist", async () => {
  const { classId, ids } = await newClass(["Alma"]);
  await save(classId, inFirstSeats(ids));
  expect((await loadShowTab(sql, me, classId))!.isReady).toBe(true);
  expect(await loadShow(sql, colleague, classId)).toBe(null);
  expect(await loadShowTab(sql, colleague, classId)).toBe(null);
  expect(await loadShow(sql, me, 999_999)).toBe(null);
});

test("it is one query, however large the class is", async () => {
  for (const size of [2, 24]) {
    const { classId, ids } = await newClass(Array.from({ length: size }, (_, i) => `s${i}`));
    await save(classId, inFirstSeats(ids));
    queries = 0;
    expect((await loadShow(sql, me, classId))?.plan).not.toBe(null);
    expect(queries).toBe(1);
  }
});

import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { afterAll, beforeAll, expect, test } from "vitest";
import { freshDatabase } from "../../scripts/fresh-database.mjs";
import { createClass, deleteClass, loadClasses, loadRoster } from "./classes";
import type { TeacherId } from "./login";
import { newTeacher } from "./new-teacher";
import { loadPlanner, saveDraft, saveDraftIn } from "./planner";
import { publish } from "./publish";
import { loadPublishedPlan } from "./published-plan";
import { addStudent } from "./students";

let url: string;
let sql: postgres.Sql;
let owner: TeacherId;
let colleague: TeacherId;
let queries = 0;

beforeAll(async () => {
  url = await freshDatabase("sidemakker_classes_test");
  sql = postgres(url, {
    debug: () => void queries++,
    onnotice: () => {},
    max: 1,
  });
  owner = await newTeacher(sql, "laerer@example.com");
  colleague = await newTeacher(sql, "kollega@example.com");
});
afterAll(() => sql.end());

test("opening a plan takes a fixed number of queries with 2 or 30 owned classes", async () => {
  await sql`delete from classes where teacher_id = ${owner} and id > 2`;
  expect(await queriesToOpen(2)).toBe(2);

  await sql`
    insert into classes (name, room_id, teacher_id)
    select 'Lavendel ' || number, (select min(id) from rooms), ${owner}
    from generate_series(3, 30) number`;
  expect(await queriesToOpen(30)).toBe(2);
  expect(await loadClasses(sql, colleague)).toEqual([]);
});

test("class lists and rosters only include classes owned by the signed-in teacher", async () => {
  const [ownClass] = await sql<{ id: number; name: string }[]>`
    insert into classes (name, room_id, teacher_id)
    select 'Røn', min(id), ${colleague} from rooms returning id, name`;
  await sql`insert into classes (name, room_id) select 'Uden ejer', min(id) from rooms`;
  const own = [ownClass!];
  expect(await loadClasses(sql, colleague)).toEqual(own);
  expect((await loadPlanner(sql, colleague, ownClass!.id))?.classes).toEqual(own);
  expect((await loadRoster(sql, colleague, ownClass!.id))?.classes).toEqual(own);
  expect(await loadRoster(sql, colleague, 1)).toBeNull();
});

async function queriesToOpen(count: number) {
  queries = 0;
  expect((await loadPlanner(sql, owner, 1))?.classes).toHaveLength(count);
  return queries;
}

const students = ["Åse", "Emma K", "Emma S"];
const create = (teacher: TeacherId, name: string, names = students) =>
  createClass(sql, teacher, { name, students: names });

test("a new class belongs to the teacher who made it, and can be seated at once", async () => {
  const id = await create(owner, "Ny med elever");
  if (id === "taken") throw new Error("The name was free");
  const planner = await loadPlanner(sql, owner, id);
  expect(planner?.students.map(({ name }) => name)).toEqual(["Emma K", "Emma S", "Åse"]);
  expect(planner?.tables).toHaveLength(12);
  expect(planner?.seats).toEqual([]);
  expect(await loadPlanner(sql, colleague, id)).toBeNull();
});

test("trying again can't make the same class twice, not even at the same time", async () => {
  const several = postgres(url, { onnotice: () => {} });
  const made = await Promise.all(
    Array.from({ length: 5 }, () => createClass(several, owner, { name: "Samtidig", students })),
  );
  await several.end();
  expect(made.filter((id) => id === "taken")).toHaveLength(4);
  expect(await create(owner, "sAMTIDIG")).toBe("taken");
  // What a colleague calls their classes is nobody else's business.
  expect(await create(colleague, "Samtidig")).toBeTypeOf("number");
});

test("if a student can't be stored, there is no class either", async () => {
  await expect(create(owner, "Halv", ["Alma", "Bo", "Bo"])).rejects.toThrow("students");
  expect((await loadClasses(sql, owner)).map(({ name }) => name)).not.toContain("Halv");
});

async function queriesToCreate(size: number) {
  const names = Array.from({ length: size }, (_, i) => `Elev ${i}`);
  queries = 0;
  await create(owner, `Med ${size}`, names);
  return queries;
}

test("a class takes the same number of queries with 2 or 30 students", async () => {
  expect(await queriesToCreate(30)).toBe(await queriesToCreate(2));
});

/** The tables that hold nothing about a class. A new table must be put here, or filled below. */
const NOT_ABOUT_CLASSES = [
  "devices",
  "known_devices",
  "migrations",
  "rooms",
  "teacher",
  "waiting_devices",
  "wrong_codes",
];

/** How many rows in each table hold the number of the class, or any of the words. */
async function rowsAbout(classId: number, words: string[]): Promise<Record<string, number>> {
  const tables = await sql<{ name: string }[]>`
    select table_name as name from information_schema.tables
    where table_schema = 'public' and table_type = 'BASE TABLE' order by name`;
  const counts: [string, number][] = [];
  for (const { name } of tables) {
    const [row] = await sql<{ count: number }[]>`
      select count(*)::int as count from ${sql(name)} as t
      where to_jsonb(t)->>'class_id' = ${String(classId)}
        or exists (select from unnest(${words}::text[]) word where strpos(to_jsonb(t)::text, word) > 0)`;
    counts.push([name, row!.count]);
  }
  return Object.fromEntries(counts);
}

const planFor = (classId: number, seated: { id: string }[]) => ({
  classId,
  seats: Array.from({ length: 24 }, (_, i) => seated[i]?.id ?? null),
  locked: [],
  randomized: null,
  turn: { page: randomUUID(), number: 1 },
});

/** A class with something in every table, and the words that only it has. */
async function fullClass(name: string, names: string[]) {
  const classId = await create(owner, name, names);
  if (classId === "taken") throw new Error("The name was free");
  const { students: made } = (await loadPlanner(sql, owner, classId))!;
  // The first two share a table in the plan, so the rule has to be that they must.
  const [one, other] = made
    .slice(0, 2)
    .map(({ id }) => id)
    .toSorted();
  await sql`
    insert into rules (class_id, one, other, kind) values (${classId}, ${one!}, ${other!}, 'together')`;
  const plan = planFor(classId, made);
  const code = await publish(sql, owner, plan);
  if (code === null) throw new Error("The plan follows the rule");
  return { classId, plan, code, words: [name, code, ...names, ...made.map(({ id }) => id)] };
}

test("nothing about a deleted class is left in any table, and its code is like a wrong one", async () => {
  const { classId, plan, code, words } = await fullClass("Slettes", ["Dagny", "Birk", "Tove"]);
  const other = await fullClass("Bliver", ["Alma", "Bo"]);
  const before = await rowsAbout(classId, words);
  const empty = Object.keys(before).filter((table) => before[table] === 0);
  expect(empty, "fill the new table above, or say that it isn't about a class").toEqual(
    NOT_ABOUT_CLASSES,
  );
  const others = await rowsAbout(other.classId, other.words);
  const rooms = await sql`select * from rooms`;

  expect(await deleteClass(sql, owner, { classId, className: "Slettes" })).toBe(true);
  const nothing = Object.fromEntries(Object.keys(before).map((table) => [table, 0]));
  expect(await rowsAbout(classId, words)).toEqual(nothing);
  expect(await loadPublishedPlan(sql, code)).toBe(await loadPublishedPlan(sql, "ABCD2345"));
  expect(await rowsAbout(other.classId, other.words)).toEqual(others);
  expect([...(await sql`select * from rooms`)]).toEqual([...rooms]);

  // Another window that still shows the class can't bring any of it back.
  expect(await saveDraft(sql, owner, planFor(classId, []))).toBe(false);
  expect(await saveDraft(sql, owner, plan)).toBe(false);
  expect(await publish(sql, owner, plan)).toBe(null);
  expect(await addStudent(sql, owner, { classId, name: "Dagny" })).toBe(null);
  expect(await deleteClass(sql, owner, { classId, className: "Slettes" })).toBe(null);
  expect(await rowsAbout(classId, words)).toEqual(nothing);
});

test("a class is only deleted by its own teacher, and with its name", async () => {
  const { classId, words } = await fullClass("Bevares", ["Liv", "Otto"]);
  const before = await rowsAbout(classId, words);
  for (const className of ["Bevare", "Bliver"]) {
    expect(await deleteClass(sql, owner, { classId, className })).toBe("other name");
  }
  expect(await deleteClass(sql, colleague, { classId, className: "Bevares" })).toBe(null);
  expect(await rowsAbout(classId, words)).toEqual(before);
});

test("a plan that is being saved while the class is deleted leaves nothing behind", async () => {
  const { classId, plan, words } = await fullClass("Samtidigt væk", ["Runa", "Viggo"]);
  await sql`delete from drafts where class_id = ${classId}`;
  const window = postgres(url, { onnotice: () => {} });
  let deleting: Promise<unknown> | undefined;
  await window.begin(async (tx) => {
    expect(await saveDraftIn(tx, owner, plan)).toBe(true);
    deleting = deleteClass(sql, owner, { classId, className: "Samtidigt væk" });
    await new Promise((resolve) => setTimeout(resolve, 300));
  });
  expect(await deleting).toBe(true);
  await window.end();
  expect(Object.entries(await rowsAbout(classId, words)).filter(([, count]) => count)).toEqual([]);
});

test("a plan that is saved just after the class was deleted leaves nothing behind either", async () => {
  const { classId, plan, words } = await fullClass("Lige slettet", ["Saga", "Aksel"]);
  const window = postgres(url, { onnotice: () => {} });
  let saving: Promise<unknown> | undefined;
  await sql.begin(async (tx) => {
    await tx`delete from classes where id = ${classId}`;
    // It still sees the class when it starts, and the database stops it in the end.
    saving = saveDraft(window, owner, plan).catch(() => false);
    await new Promise((resolve) => setTimeout(resolve, 300));
  });
  expect(await saving).toBe(false);
  await window.end();
  expect(Object.entries(await rowsAbout(classId, words)).filter(([, count]) => count)).toEqual([]);
});

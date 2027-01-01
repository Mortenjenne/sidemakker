import postgres from "postgres";
import { afterAll, beforeAll, expect, test } from "vitest";
import { freshDatabase } from "../../scripts/fresh-database.mjs";
import { createClass, loadClasses, loadRoster } from "./classes";
import type { TeacherId } from "./login";
import { newTeacher } from "./new-teacher";
import { loadPlanner } from "./planner";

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
  expect(await queriesToOpen(2)).toBe(3);

  await sql`
    insert into classes (name, room_id, teacher_id)
    select 'Lavendel ' || number, (select min(id) from rooms), ${owner}
    from generate_series(3, 30) number`;
  expect(await queriesToOpen(30)).toBe(3);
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

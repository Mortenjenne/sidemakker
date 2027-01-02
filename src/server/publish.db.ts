import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { afterAll, beforeAll, expect, test } from "vitest";
import { freshDatabase } from "../../scripts/fresh-database.mjs";
import { isFree } from "../room/placing";
import { isClassCode } from "./class-code";
import type { TeacherId } from "./login";
import { newTeacher } from "./new-teacher";
import { loadPlanner, saveDraft, type Seats } from "./planner";
import { publish, replaceCode } from "./publish";
import { loadPublishedPlan } from "./published-plan";

let sql: postgres.Sql;
let student: postgres.Sql;
let queries = 0;
let me: TeacherId;

beforeAll(async () => {
  const url = await freshDatabase("sidemakker_publish_test");
  const quiet = { onnotice: () => {} };
  sql = postgres(url, quiet);
  const asStudent = url.replace("//postgres@", "//sidemakker_student@");
  student = postgres(asStudent, { ...quiet, debug: () => void queries++ });
  me = await newTeacher(sql, "laerer@example.com");
  // The plans below are in the order of the names. What rules do to a plan is tried in rules.db.ts.
  await sql`delete from rules`;
});
afterAll(() => Promise.all([sql.end(), student.end()]));

const page = randomUUID();
let number = 0;
const inOrder = (classId: number, seats: Seats, locked: string[] = []) => ({
  classId,
  seats,
  locked,
  randomized: null,
  turn: { page, number: ++number },
});
const publishFor = (classId: number, seats: Seats) => publish(sql, me, inOrder(classId, seats));
const saveFor = (classId: number, seats: Seats) => saveDraft(sql, me, inOrder(classId, seats));

async function seatsFor(classId: number): Promise<Seats> {
  const { students, tables } = (await loadPlanner(sql, me, classId))!;
  return Array.from({ length: tables.length * 2 }, (_, i) => students[i]?.id ?? null);
}

test("the student page gets names, tables, seats and the room, and nothing else", async () => {
  const seats = await seatsFor(2);
  const code = (await publishFor(2, seats))!;
  expect(isClassCode(code)).toBe(true);

  const plan = (await loadPublishedPlan(student, code))!;
  expect(Object.keys(plan).toSorted()).toEqual(["room", "tables"]);
  expect(plan.room).toEqual({ width: 800, depth: 800 });
  expect(plan.tables).toHaveLength(12);
  for (const table of plan.tables) {
    expect(Object.keys(table).toSorted()).toEqual(["names", "x", "y"]);
  }
  const { students } = (await loadPlanner(sql, me, 2))!;
  const names = new Map(students.map(({ id, name }) => [id, name]));
  expect(plan.tables.flatMap((table) => table.names)).toEqual(
    seats.map((id) => (id ? names.get(id) : null)),
  );
});

test("nothing the students get tells who is locked", async () => {
  const seats = await seatsFor(2);
  const code = (await publishFor(2, seats))!;
  const before = await loadPublishedPlan(student, code);
  const locked = [seats[0]!, seats[3]!];
  expect(await publish(sql, me, inOrder(2, seats, locked))).toBe(code);
  const planner = (await loadPlanner(sql, me, 2))!;
  expect(planner.locked).toEqual(locked);
  // And locking alone doesn't make the published plan an old one.
  await saveDraft(sql, me, inOrder(2, seats, [seats[5]!]));
  expect((await loadPlanner(sql, me, 2))?.published?.isNewest).toBe(true);
  expect(await loadPublishedPlan(student, code)).toEqual(before);
});

test("a newer draft stays hidden until it is published, and the code stays the same", async () => {
  const seats = await seatsFor(1);
  const code = (await publishFor(1, seats))!;
  const before = await loadPublishedPlan(student, code);
  expect((await loadPlanner(sql, me, 1))?.published).toEqual({ code, isNewest: true });
  // Saving the same plan once more doesn't make it a newer one.
  await saveFor(1, seats);
  expect((await loadPlanner(sql, me, 1))?.published).toEqual({ code, isNewest: true });

  const turned = seats.toReversed();
  await saveFor(1, turned);
  expect(await loadPublishedPlan(student, code)).toEqual(before);
  expect((await loadPlanner(sql, me, 1))?.published).toEqual({ code, isNewest: false });

  expect(await publishFor(1, turned)).toBe(code);
  expect(await loadPublishedPlan(student, code)).not.toEqual(before);
});

test("publishing that was held up on the way doesn't replace a newer plan", async () => {
  const seats = await seatsFor(1);
  const late = inOrder(1, seats);
  const code = (await publishFor(1, seats.toReversed()))!;
  const newest = await loadPublishedPlan(student, code);
  expect(await publish(sql, me, late)).toBe(null);
  expect(await loadPublishedPlan(student, code)).toEqual(newest);
});

test("a plan that can't be right is not published, and the old one stays", async () => {
  const code = (await publishFor(1, await seatsFor(1)))!;
  const before = await loadPublishedPlan(student, code);
  expect(await publishFor(1, await seatsFor(2))).toBe(null);
  expect(await loadPublishedPlan(student, code)).toEqual(before);
});

test("a colleague can't publish my class, and the students still see my plan", async () => {
  const colleague = await newTeacher(sql, "kollega@example.com");
  const seats = await seatsFor(1);
  const code = (await publishFor(1, seats))!;
  const before = await loadPublishedPlan(student, code);
  const other = { ...inOrder(1, seats.toReversed()), turn: { page: randomUUID(), number: 1 } };
  expect(await publish(sql, colleague, other)).toBe(null);
  expect(await loadPublishedPlan(student, code)).toEqual(before);
});

test("only the known fields of a table are copied, whatever else a room may hold one day", async () => {
  await sql`update rooms set tables = (
    select jsonb_agg(spot || '{"note": "quiet corner"}') from jsonb_array_elements(tables) spot)`;
  const code = (await publishFor(2, await seatsFor(2)))!;
  const plan = JSON.stringify(await loadPublishedPlan(student, code));
  expect(plan).toContain("Alma");
  expect(plan).not.toContain("quiet");
});

test("if the copy can't be made, the draft isn't changed either", async () => {
  await sql`alter table published add constraint never check (class_id <> 4)`;
  await expect(publishFor(4, await seatsFor(4))).rejects.toThrow("never");
  expect((await loadPlanner(sql, me, 4))?.seats).toEqual([]);
  await sql`alter table published drop constraint never`;
});

test("the student page's user is refused everything but looking up a plan", async () => {
  const code = (await publishFor(1, await seatsFor(1)))!;
  const refused = [
    "select * from rules",
    "select * from students",
    "select * from classes",
    "select * from drafts",
    "select * from rooms",
    "select * from migrations",
    "select * from published",
    "select class_id from published",
    "delete from published",
    "update published set code = code",
    "insert into published (code) values ('ABCD2345')",
    "create table mine (id integer)",
    "create temporary table mine (id integer)",
  ];
  for (const query of refused) {
    await expect(
      student.begin("read write", (tx) => tx.unsafe(query)),
      query,
    ).rejects.toThrow("permission denied");
  }
  expect(await loadPublishedPlan(student, code)).not.toBe(null);
});

test("no table or right is forgotten in the list above", async () => {
  const rights = await sql`
    select table_name, wanted from information_schema.tables,
      unnest(array['insert', 'update', 'delete', 'truncate', 'references', 'trigger']) wanted
    where table_schema = 'public'
      and (has_table_privilege('sidemakker_student', table_name::regclass, wanted)
        or (wanted in ('insert', 'update', 'references')
          and has_any_column_privilege('sidemakker_student', table_name::regclass, wanted)))`;
  expect([...rights]).toEqual([]);

  const open = await sql`
    select table_name, column_name from information_schema.columns
    where table_schema = 'public'
      and has_column_privilege('sidemakker_student', table_name::regclass, column_name, 'select')
    order by column_name`;
  expect(open.map((row) => `${row["table_name"]}.${row["column_name"]}`)).toEqual([
    "published.code",
    "published.plan",
  ]);
});

test("30 students at once: one query each, through the index", async () => {
  const code = (await publishFor(1, await seatsFor(1)))!;
  queries = 0;
  await Promise.all(Array.from({ length: 30 }, () => loadPublishedPlan(student, code)));
  expect(queries).toBe(30);
  const plan = await sql.begin(async (tx) => {
    // With so few rows Postgres would rather read them all. This asks if it could use the index.
    await tx`set local enable_seqscan = off`;
    return tx`explain select plan from published where code = ${code}`;
  });
  expect(JSON.stringify(plan)).toContain("published_pkey");
});

test("someone else on the same server can't even open this database", async () => {
  const [row] = await sql`
    select has_database_privilege('public', current_database(), 'connect') as everyone,
      has_database_privilege('sidemakker_student', current_database(), 'connect') as student,
      has_database_privilege('sidemakker_student', current_database(), 'create') as may_create`;
  expect(row).toEqual({ everyone: false, student: true, may_create: false });
});

test("a name can't hide letters or turn the text around", async () => {
  for (const name of ["Al\u202ema", "Al\u2066ma", "Al\u200bma", "Al\nma", " Alma", ""]) {
    const add = sql`insert into students (class_id, name) values (1, ${name})`;
    await expect(add, JSON.stringify(name)).rejects.toThrow("check constraint");
  }
});

test("no table in the made-up room overlaps another or goes through a wall", async () => {
  const { room, tables } = (await loadPlanner(sql, me, 1))!;
  const placed = tables.map((spot) => ({ ...spot, angle: 0 }));
  placed.forEach((table, i) => {
    expect(isFree(table, placed.toSpliced(i, 1), room)).toBe(true);
  });
});

test("a new code opens the same plan, and the old one is like any wrong code", async () => {
  const seats = await seatsFor(1);
  const old = (await publishFor(1, seats))!;
  const plan = await loadPublishedPlan(student, old);
  const code = (await replaceCode(sql, me, { classId: 1, code: old }))!;
  expect(isClassCode(code)).toBe(true);
  expect(code).not.toBe(old);
  expect(await loadPublishedPlan(student, old)).toBe(null);
  expect(await loadPublishedPlan(student, code)).toEqual(plan);
  // The plan is as new as it was, and the next one keeps the new code.
  expect((await loadPlanner(sql, me, 1))?.published).toEqual({ code, isNewest: true });
  expect(await publishFor(1, seats.toReversed())).toBe(code);
});

test("asking again about a code that is stopped gives the one that came instead", async () => {
  const old = (await publishFor(1, await seatsFor(1)))!;
  const code = await replaceCode(sql, me, { classId: 1, code: old });
  expect(await replaceCode(sql, me, { classId: 1, code: old })).toBe(code);
});

test("only the owner can change a code, and only for a class that is published", async () => {
  const colleague = await newTeacher(sql, "nabo@example.com");
  const code = (await publishFor(1, await seatsFor(1)))!;
  expect(await replaceCode(sql, colleague, { classId: 1, code })).toBe(null);
  expect(await loadPublishedPlan(student, code)).not.toBe(null);
  // Class 3 has no plan, and a code from another class doesn't help.
  expect(await replaceCode(sql, me, { classId: 3, code })).toBe(null);
  expect(await loadPublishedPlan(student, code)).not.toBe(null);
});

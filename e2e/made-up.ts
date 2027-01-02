import postgres, { type Sql } from "postgres";
import { databaseServer } from "../scripts/fresh-database.mjs";
import type { Standing } from "../src/room/room";
import { newClassCode } from "../src/server/class-code";

async function inDatabase<T>(work: (sql: Sql) => Promise<T>): Promise<T> {
  const sql = postgres(`${databaseServer}/sidemakker_e2e_test`, { max: 1 });
  try {
    return await work(sql);
  } finally {
    await sql.end();
  }
}

export async function makeClassForTeacher(email: string, name: string): Promise<void> {
  await inDatabase(async (sql) => {
    await sql`
      insert into classes (name, room_id, teacher_id)
      select ${name}, (select min(id) from rooms), id
      from teacher where email = ${email}`;
  });
}

/** A copy of one of the made-up classes, so tests that run at the same time don't share a plan. */
export function classOfItsOwn(like: string, name = "Copy"): Promise<string> {
  return inDatabase(async (sql) => `/teacher/classes/${await copyClass(sql, like, name)}`);
}

async function copyClass(sql: Sql, like: string, name = "Copy"): Promise<number> {
  const [original] = await sql<{ id: number }[]>`select id from classes where name = ${like}`;
  const [copy] = await sql<{ id: number }[]>`
    insert into classes (name, room_id, teacher_id)
    select ${name}, room_id, teacher_id from classes where id = ${original!.id} returning id`;
  const from = original!.id;
  const to = copy!.id;
  await sql`
    insert into students (class_id, name)
    select ${to}, name from students where class_id = ${from}`;
  await sql`
    insert into rules (class_id, one, other, kind)
    select ${to}, least(a2.id, b2.id), greatest(a2.id, b2.id), kind
    from rules
    join students a on a.id = one join students a2 on a2.class_id = ${to} and a2.name = a.name
    join students b on b.id = other join students b2 on b2.class_id = ${to} and b2.name = b.name
    where rules.class_id = ${from}`;
  return to;
}

const NAMES = [
  ["Alma", "Noah"],
  ["Emma K", "Oskar"],
  ["Christoffer", "Ida"],
  ["Maja", "Valdemar"],
  ["Åse", "Emil"],
  ["Emma S", "Yusuf"],
  ["Wilhelmina", "Bo"],
  ["Freja", "Anne-Sophie"],
  ["Mohammed", "Zoe"],
  ["Laura", "Ægir"],
  ["Amina", "Sebastian"],
  ["Øyvind", "Clara"],
];

/** A published plan where we know who sits where, and its code. */
export function publishedPlan(): Promise<string> {
  return inDatabase(async (sql) => {
    const classId = await copyClass(sql, "Eksempel");
    const code = newClassCode();
    await sql`
      insert into published (class_id, code, plan)
      select ${classId}, ${code}, jsonb_build_object(
        'room', jsonb_build_object('width', width, 'depth', depth),
        'tables', (
          select jsonb_agg(spot || jsonb_build_object('names', names->(place::int - 1)) order by place)
          from jsonb_array_elements(tables) with ordinality as all_tables (spot, place)
        ))
      from rooms, (select ${sql.json(NAMES)}::jsonb as names) as made_up
      where rooms.id = (select room_id from classes where id = ${classId})`;
    return code;
  });
}

/** A full class in a room of its own, where the tables stand like this. */
export function classWithTables(name: string, tables: readonly Standing[]): Promise<string> {
  return inDatabase(async (sql) => {
    const classId = await copyClass(sql, "Eksempel", name);
    await sql`
      with room as (
        insert into rooms (name, width, depth, tables, teacher_id)
        select ${name}, 800, 800, ${sql.json([...tables])}, teacher_id
        from classes where id = ${classId} returning id
      )
      update classes set room_id = (select id from room) where id = ${classId}`;
    return `/teacher/classes/${classId}`;
  });
}

/** Three groups of four tables that touch each other. */
export const crowdedClass = () =>
  classWithTables(
    "Crowded",
    [150, 400, 650].flatMap((x, group) =>
      [-60, 60].flatMap((aside) =>
        [-52.5, 52.5].map((behind) => ({ x: x + aside, y: 200 + group * 200 + behind })),
      ),
    ),
  );

/** Two arms that face each other, and a back that faces the board. */
export const horseshoeClass = () =>
  classWithTables("Horseshoe", [
    ...[200, 320, 440, 560].map((y) => ({ x: 100, y, angle: 90 })),
    ...[220, 340, 460, 580].map((x) => ({ x, y: 720 })),
    ...[200, 320, 440, 560].map((y) => ({ x: 700, y, angle: 270 })),
  ]);

/** Six groups of four students, face to face. */
export const groupsClass = () =>
  classWithTables(
    "Groups",
    [200, 600].flatMap((x) =>
      [150, 400, 650].flatMap((y) => [
        { x, y: y - 52.5, angle: 180 },
        { x, y: y + 52.5 },
      ]),
    ),
  );

export const withClassName = (address: string, name: string): Promise<void> =>
  inDatabase(async (sql) => {
    await sql`update classes set name = ${name} where id = ${Number(address.split("/").at(-1))}`;
  });

/** Gives the students of a class the longest names that are common, so the drawing is tried hard. */
export function withLongNames(address: string): Promise<void> {
  const long = [
    "Christoffer",
    "Wilhelmina",
    "Anne-Sophie",
    "Maximilian",
    "Charlotte M",
    "Mohammed A",
  ];
  return inDatabase(async (sql) => {
    const classId = Number(address.split("/").at(-1));
    const students = await sql<{ id: string }[]>`
      select id from students where class_id = ${classId} order by id`;
    // Out of the way first, because two in a class can't have the same name on the way either.
    await sql`update students set name = left(id::text, 30) where class_id = ${classId}`;
    for (const [i, { id }] of students.entries()) {
      const name =
        i < long.length ? long[i]! : `${long[i % long.length]!} ${"ABCDEFGHIJKLMNOPQRSTUVWXYZ"[i]}`;
      await sql`update students set name = ${name} where id = ${id}`;
    }
  });
}

/**
 * Two classes in a room that no other test uses, and how the tables stand there. The rest of the made-up
 * classes share the teacher's own room, so a table that is moved there would move in other tests too.
 */
export function classesInOwnRoom(
  extraStudents: string[] = [],
): Promise<{ one: string; other: string }> {
  return inDatabase(async (sql) => {
    const ids = [
      await copyClass(sql, "Eksempel", "Linde"),
      await copyClass(sql, "Eksempel", "Birk"),
    ];
    if (extraStudents.length > 0) {
      await sql`insert into students (class_id, name)
        select ${ids[0]!}, name from unnest(${extraStudents}::text[]) as names(name)`;
    }
    await sql`
      with room as (
        insert into rooms (name, width, depth, tables, teacher_id)
        select rooms.name, width, depth, tables, rooms.teacher_id
        from rooms join classes on room_id = rooms.id where classes.id = ${ids[0]!} returning id
      )
      update classes set room_id = (select id from room) where id = any(${ids}::int[])`;
    const [one, other] = ids.map((id) => `/teacher/classes/${id}`) as [string, string];
    return { one, other };
  });
}

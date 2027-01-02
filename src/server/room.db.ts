import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { afterAll, beforeAll, expect, test } from "vitest";
import { freshDatabase } from "../../scripts/fresh-database.mjs";
import { insideRoom, overlaps } from "../room/placing";
import { createClass, loadRoster } from "./classes";
import type { TeacherId } from "./login";
import { newTeacher } from "./new-teacher";
import { loadPlanner, type Seats } from "./planner";
import { publish } from "./publish";
import { moveTableInRoom } from "./room";

let sql: postgres.Sql;

beforeAll(async () => {
  sql = postgres(await freshDatabase("sidemakker_room_test"), { onnotice: () => {} });
  // The first account takes over the made-up classes, and isn't used here.
  await newTeacher(sql, "foerst@example.com");
});
afterAll(() => sql.end());

/** A teacher with two classes, new for each test. */
async function newRoom() {
  const teacher = await newTeacher(sql, `${randomUUID()}@example.com`);
  return { teacher, one: await newClass(teacher, "En"), other: await newClass(teacher, "To") };
}

async function newClass(teacher: TeacherId, name: string) {
  const id = await createClass(sql, teacher, { name, students: ["Alma", "Bo"] });
  if (id === "taken") throw new Error("The name was free");
  return id;
}

const open = async (teacher: TeacherId, classId: number) =>
  (await loadPlanner(sql, teacher, classId))!;

async function publishNow(teacher: TeacherId, classId: number) {
  const { students } = await open(teacher, classId);
  const seats: Seats = Array.from({ length: 24 }, (_, i) => students[i]?.id ?? null);
  const turn = { page: randomUUID(), number: 1 };
  await publish(sql, teacher, { classId, seats, locked: [], randomized: null, turn });
  return seats;
}

const FREE = { x: 265, y: 215 };

test("a table that is moved in one class has moved in the other, and both see an older plan", async () => {
  const { teacher, one, other } = await newRoom();
  const seats = await publishNow(teacher, one);
  await publishNow(teacher, other);
  const before = (await open(teacher, one)).tables;

  const answer = await moveTableInRoom(sql, teacher, { classId: one, table: 2, to: FREE });
  const tables = before.with(1, FREE);
  expect(answer).toEqual({ isMoved: true, tables });
  for (const classId of [one, other]) {
    const planner = await open(teacher, classId);
    expect(planner.tables).toEqual(tables);
    expect(planner.published?.isNewest).toBe(false);
    expect((await loadRoster(sql, teacher, classId))?.published).toBe("old");
  }
  expect((await open(teacher, one)).seats).toEqual(seats);

  // Each class is published by itself, and then its students see the new room.
  await publishNow(teacher, one);
  expect((await open(teacher, one)).published?.isNewest).toBe(true);
  expect((await open(teacher, other)).published?.isNewest).toBe(false);
});

test("a colleague's room stays as it is, and they can't move a table in mine", async () => {
  const mine = await newRoom();
  const theirs = await newRoom();
  const before = (await open(theirs.teacher, theirs.one)).tables;
  const move = { classId: mine.one, table: 1, to: FREE };
  expect(await moveTableInRoom(sql, theirs.teacher, move)).toBe(null);
  expect((await open(mine.teacher, mine.one)).tables).toEqual(before);
  expect((await moveTableInRoom(sql, mine.teacher, move))?.isMoved).toBe(true);
  expect((await open(theirs.teacher, theirs.one)).tables).toEqual(before);
  // A new teacher still starts with the standard room.
  const late = await newRoom();
  expect((await open(late.teacher, late.one)).tables).toEqual(before);
  expect(await moveTableInRoom(sql, mine.teacher, { ...move, classId: 999_999 })).toBe(null);
});

test("a move that can't be made changes nothing, and tells how the tables stand", async () => {
  const { teacher, one } = await newRoom();
  const { tables } = await open(teacher, one);
  for (const [table, to] of [
    [1, { x: 390, y: 118 }],
    [1, { x: 10, y: 118 }],
    [13, FREE],
  ] as const) {
    const answer = await moveTableInRoom(sql, teacher, { classId: one, table, to });
    expect(answer).toEqual({ isMoved: false, tables });
  }
  expect((await open(teacher, one)).tables).toEqual(tables);
});

test("the same move twice is no problem", async () => {
  const { teacher, one } = await newRoom();
  const move = { classId: one, table: 1, to: FREE };
  const first = await moveTableInRoom(sql, teacher, move);
  expect(await moveTableInRoom(sql, teacher, move)).toEqual(first);
});

test("two windows that move tables to the same spot at once can't make them overlap", async () => {
  const { teacher, one, other } = await newRoom();
  const answers = await Promise.all(
    [1, 2, 4, 5].map((table, i) =>
      moveTableInRoom(sql, teacher, { classId: i % 2 ? one : other, table, to: FREE }),
    ),
  );
  expect(answers.filter((answer) => answer?.isMoved)).toHaveLength(1);
  const { room, tables } = await open(teacher, one);
  const placed = tables.map((spot) => ({ ...spot, angle: 0 }));
  expect(placed.every((table) => insideRoom(table, room))).toBe(true);
  for (const table of placed)
    expect(placed.filter((each) => overlaps(table, each))).toHaveLength(1);
});

test("two windows that move different tables at once both get their way", async () => {
  const { teacher, one, other } = await newRoom();
  const { tables } = await open(teacher, one);
  await Promise.all([
    moveTableInRoom(sql, teacher, { classId: one, table: 1, to: { x: 125, y: 118 } }),
    moveTableInRoom(sql, teacher, { classId: other, table: 12, to: { x: 675, y: 700 } }),
  ]);
  expect((await open(teacher, one)).tables).toEqual(
    tables.with(0, { x: 125, y: 118 }).with(11, { x: 675, y: 700 }),
  );
});

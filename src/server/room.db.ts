import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { afterAll, beforeAll, expect, test } from "vitest";
import { freshDatabase } from "../../scripts/fresh-database.mjs";
import { insideRoom, overlaps } from "../room/placing";
import type { Standing } from "../room/room";
import { createClass, loadRoster } from "./classes";
import type { TeacherId } from "./login";
import { newTeacher } from "./new-teacher";
import { loadPlanner, saveDraft, saveDraftIn, type Seats } from "./planner";
import { loadPublishedPlan } from "./published-plan";
import { publish } from "./publish";
import { editTablesInRoom, moveTableInRoom } from "./room";
import { removeStudent, restoreStudent } from "./students";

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

test("removing a table keeps the other seats in both classes and refuses a stale draft", async () => {
  const { teacher, one, other } = await newRoom();
  const save = async (classId: number) => {
    const { seats, tableVersion } = await open(teacher, classId);
    const [alma, bo] = await publishNow(teacher, classId);
    const plan = {
      classId,
      seats: Array.from({ length: 24 }, (_, i) => (i === 2 ? alma! : i === 4 ? bo! : null)),
      locked: [alma!, bo!],
      randomized: null,
      turn: { page: randomUUID(), number: 1 },
      tableVersion,
    };
    expect(seats).toEqual([]);
    expect(await saveDraft(sql, teacher, plan)).toBe(true);
    return plan;
  };
  const first = await save(one);
  const second = await save(other);
  const remove = { classId: one, tableVersion: 0, table: 2, kind: "remove" } as const;
  const colleague = await newRoom();
  expect(await editTablesInRoom(sql, colleague.teacher, remove)).toBeNull();
  const preview = await editTablesInRoom(sql, teacher, remove);
  expect(preview).toMatchObject({
    status: "confirm",
    affected: [
      { name: "En", count: 1 },
      { name: "To", count: 1 },
    ],
  });
  if (preview?.status !== "confirm") throw new Error("Removal needs a confirmation");
  expect(
    await editTablesInRoom(sql, teacher, { ...remove, confirmed: preview.confirmed }),
  ).toMatchObject({ status: "changed", tableVersion: 1 });
  expect(
    await editTablesInRoom(sql, teacher, { classId: one, tableVersion: 1, kind: "add" }),
  ).toMatchObject({ status: "changed", tableVersion: 2, chosen: 12 });
  expect(await saveDraft(sql, teacher, { ...first, turn: { ...first.turn, number: 2 } })).toBe(
    false,
  );
  for (const plan of [first, second]) {
    const current = await open(teacher, plan.classId);
    expect(current.seats[2]).toBe(plan.seats[4]);
    expect(current.locked).toEqual([plan.seats[4]]);
    expect(current.tables[1]?.number).toBe(3);
    expect(current.tables.at(-1)?.number).toBe(2);
    expect(current.published?.isNewest).toBe(false);
  }
});

test("the confirmation is asked again if another window seats more students there", async () => {
  const { teacher, one } = await newRoom();
  const seats = await publishNow(teacher, one);
  const remove = { classId: one, tableVersion: 0, table: 1, kind: "remove" } as const;
  const turn = { page: randomUUID(), number: 1 };
  const save = (next: Seats) =>
    saveDraft(sql, teacher, { classId: one, seats: next, locked: [], randomized: null, turn });
  await save(seats.with(1, null));
  const first = await editTablesInRoom(sql, teacher, remove);
  if (first?.status !== "confirm") throw new Error("Removal needs a confirmation");
  turn.number++;
  const saved = Promise.withResolvers<void>();
  const finish = Promise.withResolvers<void>();
  const saving = sql.begin(async (tx) => {
    expect(
      await saveDraftIn(tx, teacher, { classId: one, seats, locked: [], randomized: null, turn }),
    ).toBe(true);
    saved.resolve();
    await finish.promise;
  });
  await Promise.race([saving, saved.promise]);
  const removing = editTablesInRoom(sql, teacher, { ...remove, confirmed: first.confirmed });
  finish.resolve();
  await saving;
  expect(await removing).toMatchObject({ status: "confirm", affected: [{ name: "En", count: 2 }] });
  expect((await open(teacher, one)).seats).toEqual(seats);
});

test("undoing a student's removal finds their table by identity, even after its position or number changes", async () => {
  const { teacher, one } = await newRoom();
  const original = await publishNow(teacher, one);
  const before = (await open(teacher, one)).published!.code;
  const student = original[0]!;
  const other = original[1]!;
  const edit = { classId: one, kind: "remove", table: 1 } as const;
  // First put Alma at table 2. When table 1 goes she should return to table 2 in position 1.
  await saveDraft(sql, teacher, {
    classId: one,
    seats: original.with(0, null).with(2, student),
    locked: [student],
    randomized: null,
    turn: { page: randomUUID(), number: 1 },
  });
  const alma = (await removeStudent(sql, teacher, { classId: one, studentId: student }))!;
  const bo = (await removeStudent(sql, teacher, { classId: one, studentId: other }))!;
  expect(await editTablesInRoom(sql, teacher, { ...edit, tableVersion: 0 })).toMatchObject({
    status: "changed",
  });
  await editTablesInRoom(sql, teacher, { classId: one, kind: "add", tableVersion: 1 });
  await restoreStudent(sql, teacher, { classId: one, ...alma });
  await restoreStudent(sql, teacher, { classId: one, ...bo });
  const current = await open(teacher, one);
  expect(current.seats[0]).toBe(student);
  expect(current.seats).not.toContain(other);
  expect(current.locked).toEqual([student]);
  // The old copy is untouched and the next one has the actual table numbers.
  expect((await loadPublishedPlan(sql, before))?.tables[0]).toMatchObject({
    names: ["Alma", "Bo"],
  });
  await publish(sql, teacher, {
    classId: one,
    seats: current.seats.with(22, other),
    tableVersion: current.tableVersion,
    locked: [],
    randomized: null,
    turn: { page: randomUUID(), number: 1 },
  });
  const published = (await loadPublishedPlan(sql, before))!;
  expect(published.tables[0]).toMatchObject({ number: 2, names: ["Alma", null] });
  expect(published.tables.at(-1)).toMatchObject({ number: 1, names: ["Bo", null] });
  expect(published.tables.every((table) => !("key" in table))).toBe(true);
});

test("a full room stays as it is and the last table cannot be removed", async () => {
  const { teacher, one } = await newRoom();
  await sql`update rooms set width = 120, depth = 105, tables = '[{"x":60,"y":52.5}]'
    where id = (select room_id from classes where id = ${one})`;
  const before = await open(teacher, one);
  expect(
    await editTablesInRoom(sql, teacher, { classId: one, tableVersion: 0, kind: "add" }),
  ).toEqual({ status: "full" });
  expect(
    await editTablesInRoom(sql, teacher, {
      classId: one,
      tableVersion: 0,
      kind: "remove",
      table: 1,
    }),
  ).toEqual({ status: "last" });
  expect(await open(teacher, one)).toEqual(before);
});

test("adding and removing empty tables in any order leaves the other class's students where they sit", async () => {
  const { teacher, one, other } = await newRoom();
  const [alma, bo] = await publishNow(teacher, other);
  const before = await open(teacher, other);
  const original = before.tables[10]!;
  await saveDraft(sql, teacher, {
    classId: other,
    seats: before.seats.with(0, null).with(1, null).with(20, alma!).with(21, bo!),
    locked: [alma!, bo!],
    randomized: null,
    turn: { page: randomUUID(), number: 1 },
  });
  for (let tableVersion = 0; tableVersion < 18; tableVersion++) {
    const current = await open(teacher, other);
    const position = current.tables.findIndex(
      (table) => table.x === original.x && table.y === original.y,
    );
    expect(position).toBeGreaterThanOrEqual(0);
    expect(current.seats.slice(position * 2, position * 2 + 2)).toEqual([alma, bo]);
    expect(current.seats.filter(Boolean)).toHaveLength(2);
    expect(new Set(current.locked)).toEqual(new Set([alma, bo]));
    const empty = current.tables.flatMap((_, i) => (i === position ? [] : [i + 1]));
    const change =
      tableVersion % 3 === 0
        ? ({ kind: "add" } as const)
        : ({ kind: "remove", table: empty[Math.floor(Math.random() * empty.length)]! } as const);
    expect(
      await editTablesInRoom(sql, teacher, { classId: one, tableVersion, ...change }),
    ).toMatchObject({ status: "changed" });
  }
});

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

test("a table that is turned keeps its angle when it is moved, and can't be turned into another", async () => {
  const { teacher, one, other } = await newRoom();
  const before = (await open(teacher, one)).tables;
  const at = (to: Standing, table = 1) =>
    moveTableInRoom(sql, teacher, { classId: one, table, to });
  await at({ ...FREE, angle: 90 });
  const moved = { x: 265, y: 195, angle: 90 };
  // As from a window that was opened before the turn.
  expect(await at({ x: 265, y: 195 })).toEqual({ isMoved: true, tables: before.with(0, moved) });
  expect((await open(teacher, other)).tables[0]).toEqual(moved);

  // Beside it there is space for one that faces the same way, and not for one that faces the board.
  const beside = { x: 370, y: 195 };
  expect((await at({ ...beside, angle: 90 }, 2))?.isMoved).toBe(true);
  expect((await at({ ...beside, angle: 0 }, 2))?.isMoved).toBe(false);
  expect((await open(teacher, one)).tables[1]).toEqual({ ...beside, angle: 90 });
});

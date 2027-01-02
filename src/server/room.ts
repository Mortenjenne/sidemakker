import { randomUUID } from "node:crypto";
import type { ISql, Sql } from "postgres";
import { moveTable, othersThan } from "../room/moving";
import { spotForNewTable } from "../room/placing";
import { tableKey, tableNumber, type Room, type Standing, type Table } from "../room/room";
import type { TeacherId } from "./login";
import type { PlannerData } from "./planner";

/**
 * A table, counted from 1, and how it stands afterwards. Without an angle it keeps the one it has. The
 * class tells which room it is in.
 */
export type TableMove = { classId: number; table: number; to: Standing; tableVersion?: number };

/** How the tables stand afterwards, and whether this one could be moved. */
export type MovedTable = { isMoved: boolean; tables: Table[]; stale?: true };

type OwnRoom = Room & { id: number; tables: Table[]; tableVersion: number };

export async function lockRoom(tx: ISql, teacherId: TeacherId, classId: number) {
  const [found] = await tx<OwnRoom[]>`
    select id, width, depth, tables, table_version as "tableVersion" from rooms
    where teacher_id = ${teacherId}
      and id = (select room_id from classes where id = ${classId} and teacher_id = ${teacherId})
    for no key update`;
  return found;
}

/**
 * Moves or turns a table for every class in the teacher's room. The spot is checked with the same logic as on
 * the page, one move at a time, so two windows can't make tables overlap. Null if the teacher has no
 * such class, also when it is somebody else's.
 */
export function moveTableInRoom(
  sql: Sql,
  teacherId: TeacherId,
  { classId, table, to, tableVersion }: TableMove,
): Promise<MovedTable | null> {
  return sql.begin(async (tx) => {
    const found = await lockRoom(tx, teacherId, classId);
    if (!found) return null;
    if (found.tableVersion !== (tableVersion ?? 0)) {
      return tableVersion === undefined ? null : { isMoved: false, tables: [], stale: true };
    }
    const tables = moveTable(found.tables, table, to, found);
    if (!tables) return { isMoved: false, tables: found.tables };
    await tx`update rooms set tables = ${tx.json(tables)} where id = ${found.id}`;
    return { isMoved: true, tables };
  });
}

type Confirmed = { classId: number; count: number };
type Membership = { chosen: number | null; tables: Table[] };
type TableEditRefusal =
  | { status: "confirm"; affected: { name: string; count: number }[]; confirmed: Confirmed[] }
  | { status: "stale" | "full" | "last" | "occupied" };
export type TableChange =
  | { kind: "add" }
  | { kind: "remove"; table: number; confirmed?: Confirmed[] }
  | { kind: "undo add"; table: number };
export type TableEdit = TableChange & { classId: number; tableVersion: number };

export type EditedTables =
  | ({ status: "changed" } & Membership & Pick<PlannerData, "tableVersion" | "seats" | "locked">)
  | TableEditRefusal;

/** Changes the room and the corresponding seat pairs in all its drafts under the same room lock. */
export function editTablesInRoom(
  sql: Sql,
  teacherId: TeacherId,
  edit: TableEdit,
): Promise<EditedTables | null> {
  return sql.begin(async (tx) => {
    const room = await lockRoom(tx, teacherId, edit.classId);
    if (!room) return null;
    if (room.tableVersion !== edit.tableVersion) return { status: "stale" };
    const changed =
      edit.kind === "add"
        ? await addTable(tx, teacherId, room)
        : await removeTable(tx, teacherId, room, edit);
    if ("status" in changed) return changed;
    const tableVersion = room.tableVersion + 1;
    await tx`update rooms set tables = ${tx.json(changed.tables)}, table_version = ${tableVersion}
      where id = ${room.id}`;
    const [draft] = await tx<Pick<PlannerData, "seats" | "locked">[]>`
      select seats, locked from drafts join classes on classes.id = class_id
      where classes.id = ${edit.classId} and teacher_id = ${teacherId}`;
    return {
      status: "changed",
      ...changed,
      tableVersion,
      seats: draft?.seats ?? [],
      locked: draft?.locked ?? [],
    };
  });
}

/** Before positions change for the first time, give each existing table its own identity and number. */
const identified = (tables: readonly Table[]) =>
  tables.map((table, i) => ({
    ...table,
    key: tableKey(table, i + 1),
    number: tableNumber(table, i + 1),
  }));

async function addTable(
  tx: ISql,
  teacherId: TeacherId,
  room: OwnRoom,
): Promise<Membership | TableEditRefusal> {
  const tables = identified(room.tables);
  const spot = tables.length < 100 ? spotForNewTable(room, othersThan(tables, 0)) : null;
  if (!spot) return { status: "full" };
  const taken = new Set(tables.map(({ number }) => number));
  let number = 1;
  while (taken.has(number)) number++;
  tables.push({ ...spot, key: randomUUID(), number });
  await tx`
    update drafts set seats = seats || array[null, null]::uuid[], saved_at = clock_timestamp()
    from classes where class_id = classes.id and room_id = ${room.id} and teacher_id = ${teacherId}`;
  return { chosen: tables.length, tables };
}

async function removeTable(
  tx: ISql,
  teacherId: TeacherId,
  room: OwnRoom,
  edit: Exclude<TableChange, { kind: "add" }>,
): Promise<Membership | TableEditRefusal> {
  if (!room.tables[edit.table - 1]) return { status: "stale" };
  if (room.tables.length === 1) return { status: "last" };
  const first = edit.table * 2 - 1;
  const last = first + 1;
  const affected = await tx<(Confirmed & { name: string })[]>`
    select classes.id as "classId", classes.name, count(students.id)::int as count
    from classes join drafts on drafts.class_id = classes.id
    join students on students.class_id = classes.id and students.id = any(drafts.seats[${first}:${last}])
    where room_id = ${room.id} and teacher_id = ${teacherId}
    group by classes.id order by classes.id`;
  if (edit.kind === "undo add" && affected.length > 0) return { status: "occupied" };
  const agreed = edit.kind === "remove" ? edit.confirmed : undefined;
  if (
    affected.some(
      ({ classId, count }) =>
        !agreed?.some((seen) => seen.classId === classId && seen.count >= count),
    )
  ) {
    return {
      status: "confirm",
      affected: affected.map(({ name, count }) => ({ name, count })),
      confirmed: affected.map(({ classId, count }) => ({ classId, count })),
    };
  }
  await tx`
    update drafts set seats = seats[:${first - 1}] || seats[${last + 1}:],
      locked = array(select unnest(locked) except select unnest(seats[${first}:${last}])),
      saved_at = clock_timestamp()
    from classes where class_id = classes.id and room_id = ${room.id} and teacher_id = ${teacherId}`;
  return { chosen: null, tables: identified(room.tables).toSpliced(edit.table - 1, 1) };
}

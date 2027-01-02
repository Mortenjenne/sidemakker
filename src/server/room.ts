import type { Sql } from "postgres";
import { moveTable } from "../room/moving";
import type { Room, Standing } from "../room/room";
import type { TeacherId } from "./login";

/**
 * A table, counted from 1, and how it stands afterwards. Without an angle it keeps the one it has. The
 * class tells which room it is in.
 */
export type TableMove = { classId: number; table: number; to: Standing };

/** How the tables stand afterwards, and whether this one could be moved. */
export type MovedTable = { isMoved: boolean; tables: Standing[] };

/**
 * Moves or turns a table for every class in the teacher's room. The spot is checked with the same logic as on
 * the page, one move at a time, so two windows can't make tables overlap. Null if the teacher has no
 * such class, also when it is somebody else's.
 */
export function moveTableInRoom(
  sql: Sql,
  teacherId: TeacherId,
  { classId, table, to }: TableMove,
): Promise<MovedTable | null> {
  return sql.begin(async (tx) => {
    const [found] = await tx<(Room & { id: number; tables: Standing[] })[]>`
      select id, width, depth, tables from rooms
      where teacher_id = ${teacherId}
        and id = (select room_id from classes where id = ${classId} and teacher_id = ${teacherId})
      for no key update`;
    if (!found) return null;
    const tables = moveTable(found.tables, table, to, found);
    if (!tables) return { isMoved: false, tables: found.tables };
    await tx`update rooms set tables = ${tx.json(tables)} where id = ${found.id}`;
    return { isMoved: true, tables };
  });
}

import type { Sql } from "postgres";
import type { Room, Standing } from "../room/room";
import { callerOf } from "./caller";
import { isClassCode, readClassCode } from "./class-code";
import { inTime, studentDatabase } from "./database";
import { GuessLimit } from "./guess-limit";

/** The whole of what a student may see: first names, tables, seats and the shape of the room. */
export type PublishedPlan = {
  room: Room;
  tables: (Standing & { number?: number; names: [string | null, string | null] })[];
};

const limit = new GuessLimit();

/** One question to the database, answered through the index on the code. */
export async function loadPublishedPlan(sql: Sql, code: string): Promise<PublishedPlan | null> {
  const [row] = await sql<{ plan: PublishedPlan }[]>`
    select plan from published where code = ${code}`;
  return row?.plan ?? null;
}

/** The plan behind what someone typed, null if there is none, or "busy" if they guess too much. */
export async function findPublishedPlan(typed: unknown, headers: Headers) {
  const code = readClassCode(typed);
  // Something that can't be a code is a typing mistake, not a guess.
  if (!isClassCode(code)) return null;
  return limit.lookUp(callerOf(headers), () => inTime(loadPublishedPlan(studentDatabase(), code)));
}

import type { Sql } from "postgres";
import type { Room, Spot } from "../room/room";
import { isClassCode, readClassCode } from "./class-code";
import { studentDatabase } from "./database";
import { GuessLimit } from "./guess-limit";

/** The whole of what a student may see: first names, tables, seats and the shape of the room. */
export type PublishedPlan = {
  room: Room;
  tables: (Spot & { names: [string | null, string | null] })[];
};

const limit = new GuessLimit();

/** One question to the database, answered through the index on the code. */
export async function loadPublishedPlan(sql: Sql, code: string): Promise<PublishedPlan | null> {
  const [row] = await sql<{ plan: PublishedPlan }[]>`
    select plan from published where code = ${code}`;
  return row?.plan ?? null;
}

/** The plan behind what someone typed, null if there is none, or "busy" if they guess too much. */
export function findPublishedPlan(typed: unknown, headers: Headers) {
  const code = readClassCode(typed);
  return limit.lookUp(addressOf(headers), async () =>
    isClassCode(code) ? loadPublishedPlan(studentDatabase(), code) : null,
  );
}

/**
 * The web server in front of the app adds the address it was called from as the last one. What
 * comes before it was sent by the browser and can be made up.
 */
function addressOf(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "unknown";
}

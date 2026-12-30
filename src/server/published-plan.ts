import type { Sql } from "postgres";
import type { Room, Spot } from "../room/room";
import { isClassCode, readClassCode } from "./class-code";
import { inTime, studentDatabase } from "./database";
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
export async function findPublishedPlan(typed: unknown, headers: Headers) {
  const code = readClassCode(typed);
  // Something that can't be a code is a typing mistake, not a guess.
  if (!isClassCode(code)) return null;
  return limit.lookUp(callerOf(headers), () => inTime(loadPublishedPlan(studentDatabase(), code)));
}

/**
 * The web server in front of the app adds the address it was called from as the last one. What
 * comes before it was sent by the browser and can be made up. A home has a whole block of the long
 * addresses, so only the first half of those counts.
 */
export function callerOf(headers: Headers): string {
  const address = headers.get("x-forwarded-for")?.split(",").at(-1)?.trim().toLowerCase();
  if (!address) return "unknown";
  if (!address.includes(":") || address.includes(".")) return address;
  const [start = "", end] = address.split("::");
  const first = start.split(":").filter(Boolean);
  const last = end?.split(":").filter(Boolean) ?? [];
  const missing = Math.max(0, 8 - first.length - last.length);
  return [...first, ...Array(missing).fill("0"), ...last].slice(0, 4).join(":");
}

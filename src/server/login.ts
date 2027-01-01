import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import type { Sql } from "postgres";
import { inTime } from "./database";
import { readEmail } from "./email";
import { GuessLimit } from "./guess-limit";
import { isPassword, LONGEST_PASSWORD, NOBODYS_PASSWORD } from "./password";

/** Nobody types their own password wrong ten times in ten minutes. */
const guesses = new GuessLimit({ free: 10, window: 600_000, penalty: 3_000, waiting: 20 });

/** Each check uses 46 MiB of memory on purpose, and the server is small. */
const MOST_AT_ONCE = 2;
/** How long a device is remembered without being used. */
const KEPT = "30 days";
/** The addresses whose password is being checked right now. */
const checking = new Set<string>();

const fingerprintOf = (text: string) => createHash("sha256").update(text).digest();

export type Typed = { email: string; password: string };
type Answer = { key: string } | "wrong" | "busy";
type Account = { email: string; password: string };

/**
 * Gives the device a key of its own if both are right. It never tells which of them was wrong, not
 * even by how long it takes. "busy" means that they weren't looked at.
 *
 * Wrong ones from the same address wait for their answer. A right one doesn't, but it can be told
 * "busy" while someone on the same network keeps guessing.
 */
export async function logIn(sql: Sql, typed: Typed, caller: string): Promise<Answer> {
  const answer = await guesses.lookUp(caller, async () => {
    if (typed.password.length > LONGEST_PASSWORD) return null;
    // One address gets one place, so a guesser somewhere else can't take both.
    if (checking.has(caller) || checking.size >= MOST_AT_ONCE) return "busy";
    checking.add(caller);
    try {
      // Or a database that has gone silent would keep the place for ever.
      return await inTime(keyFor(sql, typed));
    } finally {
      checking.delete(caller);
    }
  });
  return answer ?? "wrong";
}

async function keyFor(sql: Sql, typed: Typed): Promise<{ key: string } | null> {
  const [teacher] = await sql<Account[]>`select email, password from teacher`;
  // Just as much work when the email is wrong or there is no account, so the time doesn't tell.
  const stored = teacher?.password ?? NOBODYS_PASSWORD;
  const isRightPassword = await isPassword(typed.password, stored);
  const email = fingerprintOf(readEmail(typed.email) ?? "");
  const isRightEmail = timingSafeEqual(email, fingerprintOf(teacher?.email ?? "nobody"));
  if (!isRightPassword || !isRightEmail) return null;

  const key = randomBytes(32).toString("base64url");
  // The password may have been changed since it was read. "for share" waits for a change that is on
  // its way, and then there is no such row and no new device.
  const added = await sql`
    with forgotten as (delete from devices where used_at <= now() - ${KEPT}::interval),
      same as (select from teacher where password = ${stored} for share)
    insert into devices (fingerprint) select ${fingerprintOf(key)} from same returning 1`;
  return added.length === 1 ? { key } : null;
}

/** One query, which also notes once a day that the device is still in use. */
export async function isLoggedIn(sql: Sql, key: string): Promise<boolean> {
  const fingerprint = fingerprintOf(key);
  const found = await sql`
    with noted as (
      update devices set used_at = now()
      where fingerprint = ${fingerprint}
        and used_at > now() - ${KEPT}::interval and used_at < now() - interval '1 day'
    )
    select from devices where fingerprint = ${fingerprint} and used_at > now() - ${KEPT}::interval`;
  return found.length === 1;
}

export async function logOut(sql: Sql, key: string): Promise<void> {
  await sql`delete from devices where fingerprint = ${fingerprintOf(key)}`;
}

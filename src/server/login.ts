import type { Sql } from "postgres";
import { inTime } from "./database";
import { fingerprintOf, newDeviceKey } from "./device-key";
import { readEmail } from "./email";
import { GuessLimit } from "./guess-limit";
import { isPassword, LONGEST_PASSWORD, NOBODYS_PASSWORD } from "./password";
import { Places } from "./places";

/** Nobody types their own password wrong ten times in ten minutes. */
const guesses = new GuessLimit({ free: 10, window: 600_000, penalty: 3_000, waiting: 20 });
const places = new Places();

/** How long a device is remembered without being used. */
const KEPT = "30 days";

export type Typed = { email: string; password: string };
/** A key that is logged in, or one that only waits for a code. */
type LetIn = { key: string } | { waiting: string };
export type LoginProblem = "wrong" | "busy" | "phone";
type Answer = LetIn | LoginProblem;
/** A number of its own kind, so it can't be mixed up with the number of a class. */
export type TeacherId = number & { readonly kind: "teacher" };
export type Login = { teacherId: TeacherId; email: string };

/**
 * Gives a known device a key of its own if both are right, and a new one a key for typing the code.
 * It never tells which of them was wrong, not even by how long it takes. "busy" means that they
 * weren't looked at, and "phone" that they are right, but there is no phone to get a code from.
 *
 * Wrong ones from the same address wait for their answer. A right one doesn't, but on a new device
 * it can be told "busy" while someone on the same network keeps guessing.
 */
export async function logIn(
  sql: Sql,
  typed: Typed,
  caller: string,
  device: string | null,
): Promise<Answer> {
  const answer = await guesses.lookUp(caller, async () => {
    if (typed.password.length > LONGEST_PASSWORD) return null;
    const known = device === null ? null : await inTime(findKnown(sql, typed.email, device));
    // Or a database that has gone silent would keep the place for ever.
    const check = () => inTime(keyFor(sql, typed, known));
    return known === null ? places.forStranger(caller, check) : places.forKnown(known, check);
  });
  return answer ?? "wrong";
}

/** The number of this device, if that teacher has confirmed it with a code. */
async function findKnown(sql: Sql, email: string, device: string): Promise<number | null> {
  const [known] = await sql<{ id: number }[]>`
    select known_devices.id from known_devices join teacher on teacher.id = teacher_id
    where fingerprint = ${fingerprintOf(device)} and email = ${readEmail(email)}
      and used_at > now() - ${KEPT}::interval`;
  return known?.id ?? null;
}

type Stored = { id: TeacherId; password: string; phone: string | null };

async function keyFor(
  sql: Sql,
  typed: Typed,
  known: number | null,
): Promise<LetIn | "phone" | null> {
  const [teacher] = await sql<Stored[]>`
    select id, password, phone from teacher where email = ${readEmail(typed.email)}`;
  // Just as much work when nobody has that email, so the time doesn't tell who has an account.
  const stored = teacher?.password ?? NOBODYS_PASSWORD;
  if (!(await isPassword(typed.password, stored)) || !teacher) return null;
  if (teacher.phone === null) return "phone";

  await forgetOld(sql);
  const key = newDeviceKey();
  // The password or the phone may have been changed since they were read. "for share" waits for a
  // change that is on its way, and then there is no such row and no new device.
  const same = sql`same as (
    select id from teacher
    where id = ${teacher.id} and password = ${stored} and phone = ${teacher.phone} for share
  )`;
  if (known === null) {
    const added = await sql`with ${same}
      insert into waiting_devices (fingerprint, teacher_id)
      select ${fingerprintOf(key)}, id from same returning 1`;
    return added.length === 1 ? { waiting: key } : null;
  }
  const added = await sql`
    with ${same}, used as (
      update known_devices set used_at = now()
      where id = ${known} and teacher_id = (select id from same) returning id, teacher_id
    )
    insert into devices (fingerprint, teacher_id, known_id)
    select ${fingerprintOf(key)}, teacher_id, id from used returning 1`;
  return added.length === 1 ? { key } : null;
}

/** Nothing here opens anything any more. It is only so that it doesn't pile up. */
async function forgetOld(sql: Sql): Promise<void> {
  await sql`
    with logins as (delete from devices where used_at <= now() - ${KEPT}::interval),
      known as (delete from known_devices where used_at <= now() - ${KEPT}::interval),
      waiting as (delete from waiting_devices where made_at <= now() - interval '1 day')
    delete from wrong_codes where tried_at <= now() - interval '1 day'`;
}

/**
 * Whose device this is, or null if it isn't logged in. One query, which also notes once a day that
 * the device is still in use. A login that was never confirmed with a code counts for nothing.
 */
export async function findLogin(sql: Sql, key: string): Promise<Login | null> {
  const fingerprint = fingerprintOf(key);
  const [login] = await sql<Login[]>`
    with noted as (
      update devices set used_at = now()
      where fingerprint = ${fingerprint}
        and used_at > now() - ${KEPT}::interval and used_at < now() - interval '1 day'
      returning known_id
    ), known as (
      update known_devices set used_at = now() where id in (select known_id from noted)
    )
    select teacher_id as "teacherId", email from devices join teacher on teacher.id = teacher_id
    where fingerprint = ${fingerprint} and used_at > now() - ${KEPT}::interval
      and known_id is not null`;
  return login ?? null;
}

/** The same, for everything that has no use for the email. */
export const findTeacher = async (sql: Sql, key: string): Promise<TeacherId | null> =>
  (await findLogin(sql, key))?.teacherId ?? null;

/** The device is still known afterwards, so the next time only the password is asked for. */
export async function logOut(sql: Sql, key: string): Promise<void> {
  await sql`delete from devices where fingerprint = ${fingerprintOf(key)}`;
}

import type { Sql, TransactionSql } from "postgres";
import { fingerprintOf, newDeviceKey } from "./device-key";
import type { TeacherId } from "./login";
import { stepOf, unlockKey } from "./phone";

/** So many wrong codes in so long a time, and then no more are looked at. */
const MOST_WRONG = 5;
const PAUSE = "15 minutes";
/** How long there is to type the code after the password. The cookie is kept as long. */
export const MINUTES_TO_CONFIRM = 10;

/** The key that is logged in, and the one that says the device is known. */
type Confirmed = { key: string; device: string };
export type CodeProblem = "code" | "pause" | "late";
type Asker = { id: TeacherId; phone: string; lastStep: number };

/**
 * Logs the device in if the code is right, and knows it from then on. "code" is a wrong one, or one
 * that has been used. "pause" means that it wasn't looked at, and "late" that the password must be
 * given again. `device` is the key that the browser may have already.
 */
export async function confirmDevice(
  sql: Sql,
  waiting: string,
  code: string,
  device: string | null,
): Promise<Confirmed | CodeProblem> {
  return sql.begin(async (tx) => {
    // The command locks the whole table. Asked for first, so the two never wait for each other.
    await tx`lock table teacher in row exclusive mode`;
    const teacher = await whoWaits(tx, fingerprintOf(waiting));
    if (!teacher) return "late";
    const [wrong] = await tx<{ count: number }[]>`
      select count(*)::int as count from wrong_codes
      where teacher_id = ${teacher.id} and tried_at > now() - ${PAUSE}::interval`;
    if (wrong!.count >= MOST_WRONG) return "pause";

    const key = unlockKey(teacher.phone, process.env.PHONE_PASSWORD);
    const step = stepOf(key, code, Date.now());
    if (step === null || step <= teacher.lastStep) {
      await tx`insert into wrong_codes (teacher_id) values (${teacher.id})`;
      return "code";
    }
    await tx`update teacher set last_step = ${step} where id = ${teacher.id}`;
    await tx`delete from waiting_devices where fingerprint = ${fingerprintOf(waiting)}`;
    return rememberDevice(tx, teacher.id, device);
  });
}

/**
 * The teacher is held until the end, so that codes which come at the same moment are looked at one
 * by one. The device is read after that, because a new phone or password may just have removed it.
 */
async function whoWaits(tx: TransactionSql, fingerprint: Buffer): Promise<Asker | null> {
  const [teacher] = await tx<Asker[]>`
    select id, phone, last_step as "lastStep" from teacher where phone is not null
      and id = (select teacher_id from waiting_devices where fingerprint = ${fingerprint})
    for update`;
  const stillWaits = await tx`
    select from waiting_devices where fingerprint = ${fingerprint}
      and made_at > now() - make_interval(mins => ${MINUTES_TO_CONFIRM})`;
  return teacher && stillWaits.length === 1 ? teacher : null;
}

/**
 * The browser gets a new key, because someone could have copied the one it had before the code was
 * typed. Colleagues who are known on the same computer move along to the new one.
 */
async function rememberDevice(
  tx: TransactionSql,
  teacher: TeacherId,
  before: string | null,
): Promise<Confirmed> {
  const [key, device] = [newDeviceKey(), newDeviceKey()];
  if (before !== null) {
    const old = fingerprintOf(before);
    await tx`delete from known_devices where fingerprint = ${old} and teacher_id = ${teacher}`;
    await tx`update known_devices set fingerprint = ${fingerprintOf(device)}
      where fingerprint = ${old}`;
  }
  await tx`
    with known as (
      insert into known_devices (fingerprint, teacher_id)
      values (${fingerprintOf(device)}, ${teacher}) returning id
    )
    insert into devices (fingerprint, teacher_id, known_id)
    select ${fingerprintOf(key)}, ${teacher}, id from known`;
  return { key, device };
}

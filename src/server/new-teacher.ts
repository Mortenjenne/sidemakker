import { TOTP } from "otpauth";
import type { Sql } from "postgres";
import { setTeacher } from "../../scripts/teacher.mjs";
import { confirmDevice } from "./confirm";
import { logIn, type TeacherId, type Typed } from "./login";
import { lockKey } from "./phone";

// Only for tests. Nothing in the app may import it.

/** The key in every made-up teacher's phone. */
export const PHONE = "MADEUPMADEUPMADEUPMADEUPMADEUPMA";

/** What the phone shows, now or at another time. */
export const codeAt = (timestamp = Date.now()) => TOTP.generate({ secret: PHONE, timestamp });

export const phone = () => ({ locked: lockKey(PHONE, process.env.PHONE_PASSWORD), step: 0 });

/** Makes an account in the same way as the command, and gives its number. */
export async function newTeacher(sql: Sql, email: string, password = "en lang kode kun til test") {
  await setTeacher(sql, email, password, phone());
  const [teacher] = await sql<{ id: TeacherId }[]>`select id from teacher where email = ${email}`;
  return teacher!.id;
}

/** Gives the right password on a new device, and the key for typing the code. */
export async function askForCode(sql: Sql, typed: Typed, caller: string): Promise<string> {
  const answer = await logIn(sql, typed, caller, null);
  if (typeof answer === "string" || !("waiting" in answer)) {
    throw new Error(`The right password gave ${JSON.stringify(answer)}`);
  }
  return answer.waiting;
}

/** Logs in on a new device with both. Here the same code can be used again, so nobody has to wait. */
export async function logInWithCode(sql: Sql, typed: Typed, caller: string) {
  const waiting = await askForCode(sql, typed, caller);
  await sql`update teacher set last_step = 0`;
  const answer = await confirmDevice(sql, waiting, codeAt(), null);
  if (typeof answer === "string") throw new Error(`The right code gave ${answer}`);
  return answer;
}

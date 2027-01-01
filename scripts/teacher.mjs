// Makes an account for a teacher, or gives the one with that email a new password or a new phone. Asks
// for everything, or reads it from another program: the email, the password and the phone's key, one
// on each line. They are never arguments, because those can be seen by others and are remembered.
import { text } from "node:stream/consumers";
import { pathToFileURL } from "node:url";
import postgres from "postgres";
import { readEmail } from "../src/server/email.ts";
import { lockPassword, problemWith } from "../src/server/password.ts";
import { lockKey } from "../src/server/phone.ts";
import { ask } from "./ask-teacher.mjs";

/**
 * Gives "changed" or "made". Everything happens, or nothing. Without a password or a phone, the
 * account keeps the one it has. Either of them makes the app forget that teacher's devices.
 */
export async function setTeacher(sql, email, password, phone) {
  const locked = password === null ? null : await lockPassword(password);
  return sql.begin(async (tx) => {
    // One at a time, so that only one account can be the first.
    await tx`lock table teacher in share row exclusive mode`;
    const [known] = await tx`
      update teacher set password = coalesce(${locked}, password),
        phone = coalesce(${phone?.locked ?? null}, phone),
        last_step = coalesce(${phone?.step ?? null}, last_step)
      where email = ${email} returning id`;
    if (known) await forgetDevices(tx, known.id);
    else {
      // The first one is number 1, which the version before this one counts on.
      await tx`insert into teacher (id, email, password, phone, last_step)
        select case when exists (select from teacher) then nextval('teacher_numbers') else 1 end,
          ${email}, ${locked}, ${phone?.locked ?? null}, ${phone?.step ?? 0}`;
    }
    // The made-up classes were there before any teacher. With only one, there is no doubt whose
    // they are.
    await tx`update classes set teacher_id = (select id from teacher)
      where teacher_id is null and (select count(*) from teacher) = 1`;
    return known ? "changed" : "made";
  });
}

async function forgetDevices(tx, teacher) {
  await tx`delete from known_devices where teacher_id = ${teacher}`;
  await tx`delete from waiting_devices where teacher_id = ${teacher}`;
  // Or the teacher would still have to wait, with a phone that works.
  await tx`delete from wrong_codes where teacher_id = ${teacher}`;
  // Also the ones without an owner, from an older version, because nobody knows whose they are.
  await tx`delete from devices where teacher_id = ${teacher} or teacher_id is null`;
}

/** What there is already for an email, or undefined. */
export async function findAccount(sql, email) {
  const [known] = await sql`
    select phone is not null as "hasPhone" from teacher where email = ${email}`;
  return known;
}

/** Another program knows the key it sends, so it isn't asked to prove it with a code. */
async function read() {
  const [typedEmail = "", password = "", key = ""] = (await text(process.stdin)).split(/\r?\n/);
  const email = readEmail(typedEmail);
  if (!email) throw new Error("The email can't be right");
  const problem = problemWith(password);
  if (problem) throw new Error(problem);
  if (key === "") return { email, password, phone: null };
  if (!/^[A-Z2-7]{32}$/.test(key)) throw new Error("The phone's key can't be right");
  return { email, password, phone: { locked: lockKey(key, process.env.PHONE_PASSWORD), step: 0 } };
}

/** Says what was done, so that a misspelled email is noticed. */
function summary(outcome, { password, phone }, hasPhone) {
  const done = [
    outcome === "made"
      ? "This is a new account. If you meant an old one, check the email and try again."
      : "That teacher's devices have to log in again.",
  ];
  if (outcome === "changed" && password !== null) done.unshift("The new password is set.");
  if (phone) done.push("The phone is connected. Wait for its next code before you log in.");
  if (!hasPhone) done.push("No phone is connected, so nobody can log in to it yet.");
  return done.join(" ");
}

async function run() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is missing. See .env.example.");
  const sql = postgres(process.env.DATABASE_URL, { max: 1, onnotice: () => {} });
  try {
    const find = (email) => findAccount(sql, email);
    const { stdin: input, stdout: output } = process;
    const wanted = input.isTTY ? await ask({ input, output, find }) : await read();
    const { email, password, phone } = wanted;
    if (password === null && phone === null) return console.log("Nothing was changed.");
    const outcome = await setTeacher(sql, email, password, phone);
    console.log(summary(outcome, wanted, (await find(email)).hasPhone));
  } finally {
    await sql.end();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  await run().catch((error) => {
    console.error(`Nothing was changed. ${error.message}`);
    process.exitCode = 1;
  });
}

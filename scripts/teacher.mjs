// Makes an account for a teacher, or gives the one with that email a new password. Asks for both, or
// reads them from another program, one on each line. They are never arguments, because those can be
// seen by others and are remembered.
import { createInterface } from "node:readline/promises";
import { text } from "node:stream/consumers";
import { Writable } from "node:stream";
import { pathToFileURL } from "node:url";
import postgres from "postgres";
import { readEmail } from "../src/server/email.ts";
import { lockPassword, problemWith } from "../src/server/password.ts";

/** Gives "changed" or "made". Everything happens, or nothing. */
export async function setTeacher(sql, email, password) {
  const locked = await lockPassword(password);
  return sql.begin(async (tx) => {
    // One at a time, so that only one account can be the first.
    await tx`lock table teacher in share row exclusive mode`;
    const [known] = await tx`
      update teacher set password = ${locked} where email = ${email} returning id`;
    // Also the devices without an owner, from an older version, because nobody knows whose they are.
    if (known) await tx`delete from devices where teacher_id = ${known.id} or teacher_id is null`;
    else {
      // The first one is number 1, which the version before this one counts on.
      await tx`insert into teacher (id, email, password)
        select case when exists (select from teacher) then nextval('teacher_numbers') else 1 end,
          ${email}, ${locked}`;
    }
    // The made-up classes were there before any teacher. With only one, there is no doubt whose
    // they are.
    await tx`update classes set teacher_id = (select id from teacher)
      where teacher_id is null and (select count(*) from teacher) = 1`;
    return known ? "changed" : "made";
  });
}

/** Asks for both, without showing the password. */
async function ask() {
  let isHidden = false;
  const screen = new Writable({
    write: (shown, _encoding, done) => {
      if (!isHidden) process.stdout.write(shown);
      done();
    },
  });
  const typed = createInterface({ input: process.stdin, output: screen, terminal: true });
  const stop = new AbortController();
  typed.on("SIGINT", () => stop.abort(new Error("It was stopped")));
  const askHidden = async (question) => {
    process.stdout.write(question);
    isHidden = true;
    const answer = await typed.question("", { signal: stop.signal });
    isHidden = false;
    process.stdout.write("\n");
    return answer;
  };
  try {
    const email = await typed.question("Email: ", { signal: stop.signal });
    const password = await askHidden(
      "New password, for example five random words (it isn't shown): ",
    );
    const account = check(email, password);
    if (password !== (await askHidden("The same once more: "))) {
      throw new Error("The passwords are not the same");
    }
    return account;
  } finally {
    typed.close();
  }
}

async function read() {
  const [, email = "", password = ""] = /^(.*?)\r?\n([^]*)$/.exec(await text(process.stdin)) ?? [];
  return check(email, password.replace(/\r?\n$/, ""));
}

function check(typedEmail, password) {
  const email = readEmail(typedEmail);
  if (!email) throw new Error("The email can't be right");
  const problem = problemWith(password);
  if (problem) throw new Error(problem);
  return { email, password };
}

async function run() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is missing. See .env.example.");
  const { email, password } = process.stdin.isTTY ? await ask() : await read();
  const sql = postgres(process.env.DATABASE_URL, { max: 1, onnotice: () => {} });
  try {
    const outcome = await setTeacher(sql, email, password);
    console.log(
      outcome === "made"
        ? "This is a new account. If you meant an old one, check the email and try again."
        : "The new password is set. That teacher's devices have to log in again.",
    );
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

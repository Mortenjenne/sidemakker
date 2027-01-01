// Makes the teacher's account, or gives it a new email and password. Asks for both, or reads them
// from another program, one on each line. They are never arguments, because those can be seen by
// others and are remembered.
import { createInterface } from "node:readline/promises";
import { text } from "node:stream/consumers";
import { Writable } from "node:stream";
import { pathToFileURL } from "node:url";
import postgres from "postgres";
import { readEmail } from "../src/server/email.ts";
import { lockPassword, problemWith } from "../src/server/password.ts";

/** Every device has to log in again. Both things happen, or neither. */
export async function setTeacher(sql, email, password) {
  const locked = await lockPassword(password);
  await sql.begin(async (tx) => {
    await tx`insert into teacher (email, password) values (${email}, ${locked})
      on conflict (id) do update set email = excluded.email, password = excluded.password`;
    await tx`delete from devices`;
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
    await setTeacher(sql, email, password);
  } finally {
    await sql.end();
  }
  console.log("The email and the password are set. Every device has to log in again.");
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  await run().catch((error) => {
    console.error(`Nothing was changed. ${error.message}`);
    process.exitCode = 1;
  });
}

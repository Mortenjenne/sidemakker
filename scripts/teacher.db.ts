import { spawn } from "node:child_process";
import { join } from "node:path";
import { PassThrough } from "node:stream";
import { TOTP } from "otpauth";
import postgres from "postgres";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { confirmDevice } from "../src/server/confirm";
import { findTeacher, logIn } from "../src/server/login";
import { logInWithCode, PHONE } from "../src/server/new-teacher";
import { ask } from "./ask-teacher.mjs";
import { freshDatabase } from "./fresh-database.mjs";
import { findAccount, setTeacher } from "./teacher.mjs";

let url: string;
let sql: postgres.Sql;

beforeAll(async () => {
  url = await freshDatabase("sidemakker_command_test");
  sql = postgres(url, { onnotice: () => {} });
});
afterAll(() => sql.end());

/** Runs the command as on the server, with the password sent to it instead of typed. */
async function command(password: string, email = "Laerer@example.com\n") {
  const script = join(import.meta.dirname, "teacher.mjs");
  const run = spawn(process.execPath, [script], { env: { ...process.env, DATABASE_URL: url } });
  let said = "";
  for (const stream of [run.stdout, run.stderr]) {
    stream.setEncoding("utf8").on("data", (text: string) => (said += text));
  }
  run.stdin.end(email + password);
  const code = await new Promise<number | null>((resolve) => run.on("close", resolve));
  return { code, said };
}

test("makes the account, gives it a new password, and never says what it is", async () => {
  const email = "laerer@example.com";
  const first = await command(`den første lange sætning\n${PHONE}\n`);
  expect(first).toMatchObject({ code: 0, said: expect.stringContaining("new account") });
  const device = await logInWithCode(sql, { email, password: "den første lange sætning" }, "a");

  // From Windows, where a line ends in another way. The phone is still the same.
  const second = await command("den anden lange sætning\r\n", "laerer@example.com\r\n");
  expect(second).toMatchObject({ code: 0, said: expect.stringContaining("new password") });
  expect(await findTeacher(sql, device.key)).toBe(null);
  expect(await logIn(sql, { email, password: "den første lange sætning" }, "b", null)).toBe(
    "wrong",
  );
  await logInWithCode(sql, { email, password: "den anden lange sætning" }, "c");
  for (const secret of ["lange sætning", PHONE]) {
    expect(first.said + second.said).not.toContain(secret);
  }
});

test("the first account gets the classes that are there, and the next one gets none", async () => {
  const another = await command("en kollegas egen lange kode", "kollega@example.com\n");
  expect(another).toMatchObject({ code: 0, said: expect.stringContaining("new account") });
  const owners = await sql`
    select email, count(classes.id)::int as classes
    from teacher left join classes on teacher_id = teacher.id group by email order by email`;
  expect([...owners]).toEqual([
    { email: "kollega@example.com", classes: 0 },
    { email: "laerer@example.com", classes: 4 },
  ]);
  // A class without an owner, if there ever is one, isn't handed to whoever comes next.
  await sql`insert into classes (name, room_id) select 'Forgotten', min(id) from rooms`;
  await command("en tredje lærers lange kode", "tredje@example.com\n");
  const [forgotten] = await sql`select teacher_id as id from classes where name = 'Forgotten'`;
  expect(forgotten).toEqual({ id: null });
});

test("refuses a password that is too short, or that could never be typed on the page", async () => {
  await command(`den der virker i forvejen\n${PHONE}`);
  for (const wrong of [
    "",
    "nitten tegn er kort",
    "å".repeat(1_001),
    "to linjer med\nen lang kode",
  ]) {
    const { code, said } = await command(wrong);
    expect(code, wrong.slice(0, 30)).toBe(1);
    expect(said).toContain("The password");
  }
  for (const email of ["\n", "laerer\n", "a b@example.com\n", ""]) {
    const { code, said } = await command("en helt fin lang sætning", email);
    expect(code, email).toBe(1);
    expect(said).toContain("The email");
  }
  const typed = { email: "laerer@example.com", password: "den der virker i forvejen" };
  await logInWithCode(sql, typed, "e");
});

type Talk = {
  said: string;
  answer: (after: string, text: string | ((said: string) => string)) => Promise<void>;
};

/** Has the conversation as a person at the keyboard. Gives what was asked for, or why it stopped. */
async function talk(play: (person: Talk) => Promise<void>) {
  const [input, output] = [new PassThrough(), new PassThrough()];
  const person: Talk = {
    said: "",
    async answer(after, text) {
      // The terminal moves the cursor around after each question, so it isn't the very last thing.
      await vi.waitFor(() => expect(person.said.split("|").at(-1)).toContain(after));
      person.said += "|";
      input.write(`${typeof text === "string" ? text : text(person.said)}\r`);
    },
  };
  output.setEncoding("utf8").on("data", (text: string) => (person.said += text));
  const find = (email: string) => findAccount(sql, email);
  const wanted = ask({ input, output, find });
  // If a question never comes, nobody would answer the next one either.
  const played = play(person).then(() => wanted);
  const [outcome] = await Promise.allSettled([Promise.race([wanted, played])]);
  if (outcome.status === "rejected") return { said: person.said, stopped: String(outcome.reason) };
  const { email, password, phone } = outcome.value;
  if (password !== null || phone !== null) await setTeacher(sql, email, password, phone);
  return { said: person.said, stopped: undefined, ...outcome.value };
}

const keyIn = (said: string) => /type this key in the app: ([A-Z2-7 ]+)/.exec(said)![1]!;
const codeFor = (said: string, apart = 0) =>
  TOTP.generate({ secret: keyIn(said).replaceAll(" ", ""), timestamp: Date.now() + apart });
const DIGITS = "the app shows: ";

test("connects a phone once it has shown a code, and replaces it with the same questions", async () => {
  const typed = { email: "telefon@example.com", password: "fem helt tilfældige ord her" };
  let used = "";
  const first = await talk(async (person) => {
    await person.answer("Email: ", typed.email);
    await person.answer("(it isn't shown): ", typed.password);
    await person.answer("once more: ", typed.password);
    await person.answer(DIGITS, "12345");
    await person.answer(DIGITS, (said) => (used = codeFor(said)));
  });
  expect(first.said).toContain("new account");
  expect(first.said).toContain("isn't the right code");
  expect(first.said).not.toContain(typed.password);
  const [stored] = await sql`select phone from teacher where email = ${typed.email}`;
  expect(stored?.phone).not.toContain(keyIn(first.said).replaceAll(" ", ""));

  // The code that proved it has been used, and the next one works.
  const confirm = async (code: string) => {
    const waits = await logIn(sql, typed, "d", null);
    if (typeof waits === "string" || !("waiting" in waits)) throw new Error("It didn't wait");
    return confirmDevice(sql, waits.waiting, code, null);
  };
  expect(await confirm(used)).toBe("code");
  const device = await confirm(codeFor(first.said, 30_000));
  if (typeof device === "string") throw new Error(`The next code gave ${device}`);

  // The phone is lost. The password is kept.
  const second = await talk(async (person) => {
    await person.answer("Email: ", typed.email);
    await person.answer("(it isn't shown): ", "");
    await person.answer("(y/n) ", "y");
    await person.answer(DIGITS, (said) => codeFor(said));
  });
  expect(second).toMatchObject({ password: null });
  expect(keyIn(second.said)).not.toBe(keyIn(first.said));
  expect(await findTeacher(sql, device.key)).toBe(null);
  expect(await confirm(codeFor(first.said, 30_000))).toBe("code");
  expect(await confirm(codeFor(second.said, 30_000))).toHaveProperty("key");
});

test("nothing is changed when the clocks are too far apart, or when nothing is asked for", async () => {
  const wrongClock = await talk(async (person) => {
    await person.answer("Email: ", "ur@example.com");
    await person.answer("(it isn't shown): ", "fem helt tilfældige ord her");
    await person.answer("once more: ", "fem helt tilfældige ord her");
    await person.answer(DIGITS, (said) => codeFor(said, 10 * 60_000));
  });
  expect(wrongClock.stopped).toMatch(/about (9|10) min behind the phone's/);
  expect(await findAccount(sql, "ur@example.com")).toBe(undefined);

  const nothing = await talk(async (person) => {
    await person.answer("Email: ", "telefon@example.com");
    await person.answer("(it isn't shown): ", "");
    await person.answer("(y/n) ", "n");
  });
  expect(nothing).toMatchObject({ password: null, phone: null });
});

test("without a phone the command says so, and a key that can't be right is refused", async () => {
  const email = "uden@example.com\n";
  const without = await command("fem helt tilfældige ord her\n", email);
  expect(without).toMatchObject({ code: 0, said: expect.stringContaining("No phone") });
  const wrong = await command("fem helt tilfældige ord her\nABC\n", email);
  expect(wrong).toMatchObject({ code: 1, said: expect.stringContaining("phone's key") });
});

test("the arrow up never brings the password back on the screen", async () => {
  const password = "fem helt tilfældige ord her";
  const { said } = await talk(async (person) => {
    await person.answer("Email: ", "pil@example.com");
    await person.answer("(it isn't shown): ", password);
    await person.answer("once more: ", password);
    await person.answer(DIGITS, "\u001b[A");
    await person.answer(DIGITS, (text) => codeFor(text));
  });
  expect(said).not.toContain(password);
});

test("a wrong code is asked for again, and the clock here is shown to compare with", async () => {
  const { said, stopped } = await talk(async (person) => {
    await person.answer("Email: ", "langsom@example.com");
    await person.answer("(it isn't shown): ", "fem helt tilfældige ord her");
    await person.answer("once more: ", "fem helt tilfældige ord her");
    // Two codes ago, by someone who types slowly. And from a clock that is hours away.
    await person.answer(DIGITS, (text) => codeFor(text, -60_000));
    await person.answer(DIGITS, (text) => codeFor(text, 3 * 60 * 60_000));
    await person.answer(DIGITS, (text) => codeFor(text));
  });
  expect(stopped).toBe(undefined);
  expect(said.match(/The clock here says \d\d:\d\d:\d\d/g)).toHaveLength(2);
});

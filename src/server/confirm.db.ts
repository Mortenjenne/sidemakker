import postgres from "postgres";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { freshDatabase } from "../../scripts/fresh-database.mjs";
import { setTeacher } from "../../scripts/teacher.mjs";
import { confirmDevice } from "./confirm";
import { findTeacher, logIn, logOut } from "./login";
import { askForCode, codeAt, logInWithCode, newTeacher, phone } from "./new-teacher";

const ME = { email: "laerer@example.com", password: "en lang sætning på dansk" };
const COLLEAGUE = { email: "kollega@example.com", password: "en kollegas egen lange kode" };
const HALF_MINUTE = 30_000;
let url: string;
let sql: postgres.Sql;
let caller = 0;
const somewhere = () => `caller-${caller++}`;

beforeAll(async () => {
  url = await freshDatabase("sidemakker_confirm_test");
  sql = postgres(url, { onnotice: () => {} });
  await newTeacher(sql, ME.email, ME.password);
  await newTeacher(sql, COLLEAGUE.email, COLLEAGUE.password);
});
afterAll(() => sql.end());

// Only the clock is moved. Everything that waits still works.
beforeEach(
  () => void vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-04T08:00:10Z") }),
);
afterEach(async () => {
  vi.useRealTimers();
  await sql`delete from wrong_codes`;
  await sql`update teacher set last_step = 0`;
});

const ask = (who = ME) => askForCode(sql, who, somewhere());
const confirm = (waiting: string, code: string) => confirmDevice(sql, waiting, code, null);
const isOpen = async (key: string) => (await findTeacher(sql, key)) !== null;
/** Other digits than every code that could be right just now. */
function wrongCode(): string {
  const right = [-1, 0, 1].map((steps) => codeAt(Date.now() + steps * HALF_MINUTE));
  return ["111111", "222222", "333333", "444444"].find((code) => !right.includes(code))!;
}

test("the right password on a new device opens nothing before the code is typed", async () => {
  const waiting = await ask();
  expect(await isOpen(waiting)).toBe(false);
  for (const code of ["", "abc", wrongCode()]) {
    expect(await confirm(waiting, code), code).toBe("code");
  }
  const answer = await confirm(waiting, codeAt());
  if (typeof answer === "string") throw new Error(`The right code gave ${answer}`);
  expect(await isOpen(answer.key)).toBe(true);
  expect(await isOpen(answer.device)).toBe(false);
});

test("a confirmed device only needs the password, also after it has logged out", async () => {
  const { key, device } = await logInWithCode(sql, ME, somewhere());
  await logOut(sql, key);
  expect(await isOpen(key)).toBe(false);
  const again = await logIn(sql, ME, somewhere(), device);
  expect(again).toEqual({ key: expect.stringMatching(/^[\w-]{43}$/) });
  expect(await logIn(sql, { ...ME, password: "forkert" }, somewhere(), device)).toBe("wrong");
  // It is only known to that teacher, and a made-up key is known to nobody.
  for (const [who, other] of [
    [COLLEAGUE, device],
    [ME, "A".repeat(43)],
    [ME, ""],
  ] as const) {
    expect(await logIn(sql, who, somewhere(), other)).toHaveProperty("waiting");
  }
});

test("a code that has been used is refused, and so is the one before it", async () => {
  expect(await confirm(await ask(), codeAt())).toHaveProperty("key");
  const waiting = await ask();
  expect(await confirm(waiting, codeAt())).toBe("code");
  expect(await confirm(waiting, codeAt(Date.now() - HALF_MINUTE))).toBe("code");
  vi.setSystemTime(Date.now() + HALF_MINUTE);
  expect(await confirm(waiting, codeAt())).toHaveProperty("key");
});

test("a code that is sent from many places at once only lets one of them in", async () => {
  const waiting = [];
  for (let i = 0; i < 4; i++) waiting.push(await ask());
  const answers = await Promise.all(waiting.map((key) => confirm(key, codeAt())));
  expect(answers.filter((answer) => answer !== "code")).toHaveLength(1);
});

test("after five wrong codes the right one is refused too, until 15 minutes have passed", async () => {
  // From many places at once, so each is counted before the next one is looked at.
  const waiting = [];
  for (let i = 0; i < 8; i++) waiting.push(await ask());
  const answers = await Promise.all(waiting.map((key) => confirm(key, wrongCode())));
  expect(answers.toSorted()).toEqual([...Array(5).fill("code"), ...Array(3).fill("pause")]);
  expect(await confirm(waiting[0]!, codeAt())).toBe("pause");

  // The count isn't in the app, so it is still there when the app starts again.
  vi.resetModules();
  const restarted = postgres(url);
  const { confirmDevice: afterRestart } = await import("./confirm");
  expect(await afterRestart(restarted, waiting[0]!, codeAt(), null)).toBe("pause");
  await restarted.end();

  // A colleague has a count of their own, and a device that is known isn't held up.
  expect(await confirm(await ask(COLLEAGUE), codeAt())).toHaveProperty("key");

  await sql`update wrong_codes set tried_at = tried_at - interval '14 minutes'`;
  expect(await confirm(await ask(), codeAt())).toBe("pause");
  await sql`update wrong_codes set tried_at = tried_at - interval '1 minute'`;
  expect(await confirm(await ask(), codeAt())).toHaveProperty("key");
});

test("a known device gets in while new codes are refused", async () => {
  const { device } = await logInWithCode(sql, ME, somewhere());
  const waiting = await ask();
  for (let i = 0; i < 6; i++) await confirm(waiting, wrongCode());
  expect(await confirm(waiting, codeAt())).toBe("pause");
  expect(await logIn(sql, ME, somewhere(), device)).toHaveProperty("key");
});

test("only someone who has just given the right password can try a code", async () => {
  for (const key of ["", "x", "A".repeat(43)]) expect(await confirm(key, codeAt())).toBe("late");
  const [old, used] = [await ask(), await ask()];
  await sql`update waiting_devices set made_at = made_at - interval '10 minutes'`;
  expect(await confirm(old, wrongCode())).toBe("late");
  expect([...(await sql`select * from wrong_codes`)]).toEqual([]);

  await sql`update waiting_devices set made_at = now()`;
  expect(await confirm(used, codeAt())).toHaveProperty("key");
  vi.setSystemTime(Date.now() + HALF_MINUTE);
  expect(await confirm(used, codeAt())).toBe("late");
});

test("a device is known for 30 days after it was last used", async () => {
  const { key, device } = await logInWithCode(sql, ME, somewhere());
  const passDays = async (days: number) => {
    await sql`update devices set used_at = used_at - make_interval(days => ${days})`;
    await sql`update known_devices set used_at = used_at - make_interval(days => ${days})`;
  };
  await passDays(29);
  // Opening the page counts as using it, without logging in again.
  expect(await isOpen(key)).toBe(true);
  await passDays(29);
  const again = await logIn(sql, ME, somewhere(), device);
  expect(again).toHaveProperty("key");
  await passDays(29);
  expect(await logIn(sql, ME, somewhere(), device)).toHaveProperty("key");
  await passDays(30);
  expect(await logIn(sql, ME, somewhere(), device)).toHaveProperty("waiting");
});

test("a new phone or a new password makes the app forget that teacher's devices, and no others", async () => {
  const theirs = await logInWithCode(sql, COLLEAGUE, somewhere());
  for (const change of [
    () => setTeacher(sql, ME.email, null, phone()),
    () => setTeacher(sql, ME.email, ME.password, null),
  ]) {
    const mine = await logInWithCode(sql, ME, somewhere());
    const waiting = await ask();
    await change();
    expect(await isOpen(mine.key)).toBe(false);
    expect(await logIn(sql, ME, somewhere(), mine.device)).toHaveProperty("waiting");
    expect(await confirm(waiting, codeAt())).toBe("late");
  }
  expect(await isOpen(theirs.key)).toBe(true);
  expect(await logIn(sql, COLLEAGUE, somewhere(), theirs.device)).toHaveProperty("key");
});

test("two teachers can share a computer, and its old key is worth nothing afterwards", async () => {
  const first = await logInWithCode(sql, ME, somewhere());
  const waiting = await ask(COLLEAGUE);
  const second = await confirmDevice(sql, waiting, codeAt(), first.device);
  if (typeof second === "string") throw new Error(`The right code gave ${second}`);
  for (const who of [ME, COLLEAGUE]) {
    expect(await logIn(sql, who, somewhere(), second.device)).toHaveProperty("key");
    // Someone could have copied the key before the code was typed.
    expect(await logIn(sql, who, somewhere(), first.device)).toHaveProperty("waiting");
  }
});

test("without a phone, or with a login from before there were phones, nothing opens", async () => {
  const [email, password] = ["uden-telefon@example.com", "en helt anden lang kode"];
  await setTeacher(sql, email, password, null);
  expect(await logIn(sql, { email, password }, somewhere(), null)).toBe("phone");
  expect(await logIn(sql, { email, password: "forkert" }, somewhere(), null)).toBe("wrong");
  await sql`insert into devices (fingerprint, teacher_id)
    select sha256('from before'), id from teacher where email = ${email}`;
  expect(await isOpen("from before")).toBe(false);
});

test("a copy of the database doesn't show the key behind the codes", async () => {
  const stored = await sql<{ phone: string }[]>`select phone from teacher where phone is not null`;
  for (const teacher of stored) {
    expect(Buffer.from(teacher.phone, "base64").toString("latin1")).not.toContain("MADEUP");
  }
  vi.stubEnv("PHONE_PASSWORD", "another password than the key was locked with");
  await expect(confirm(await ask(), codeAt())).rejects.toThrow();
  vi.unstubAllEnvs();
});

test("a student who guesses without a break can't keep a known device out", async () => {
  const { device } = await logInWithCode(sql, ME, "school");
  const guesses = ["school", "home"].map((from) =>
    logIn(sql, { ...ME, password: "forkert" }, from, null),
  );
  const [known, stranger] = await Promise.all([
    logIn(sql, ME, "school", device),
    logIn(sql, ME, "elsewhere", null),
  ]);
  expect(known).toHaveProperty("key");
  expect(stranger).toBe("busy");
  await Promise.all(guesses);
});

test("a new phone or a new password starts the count of wrong codes again", async () => {
  for (const change of [
    () => setTeacher(sql, ME.email, null, phone()),
    () => setTeacher(sql, ME.email, ME.password, null),
  ]) {
    const waiting = await ask();
    for (let i = 0; i < 5; i++) await confirm(waiting, wrongCode());
    expect(await confirm(waiting, codeAt())).toBe("pause");
    await change();
    await sql`update teacher set last_step = 0`;
    expect(await confirm(await ask(), codeAt())).toHaveProperty("key");
  }
});

test("typing a code just as the phone is replaced never makes either of them fail", async () => {
  for (let i = 0; i < 12; i++) {
    const waiting = await ask();
    await sql`update teacher set last_step = 0`;
    await Promise.all([confirm(waiting, codeAt()), setTeacher(sql, ME.email, null, phone())]);
  }
});

test("someone who has copied the key of a known device can't take every place with it", async () => {
  const copied = await logInWithCode(sql, ME, somewhere());
  const mine = await logInWithCode(sql, ME, somewhere());
  const flood = Array.from({ length: 20 }, () =>
    logIn(sql, { ...ME, password: "forkert" }, somewhere(), copied.device),
  );
  expect(await logIn(sql, ME, "elsewhere", null)).toHaveProperty("waiting");
  const answers = await Promise.all(flood);
  expect(answers.filter((answer) => answer === "wrong")).toHaveLength(1);
  expect(await logIn(sql, ME, somewhere(), mine.device)).toHaveProperty("key");
});

import postgres from "postgres";
import { afterAll, beforeAll, expect, test } from "vitest";
import { freshDatabase } from "../../scripts/fresh-database.mjs";
import { setTeacher } from "../../scripts/teacher.mjs";
import { confirmDevice } from "./confirm";
import { findLogin, findTeacher, logIn, logOut } from "./login";
import { codeAt, logInWithCode, newTeacher } from "./new-teacher";

const EMAIL = "laerer@example.com";
const PASSWORD = "en lang sætning på dansk";
let sql: postgres.Sql;

/** Whether the key still opens anything. */
const isLoggedIn = async (database: postgres.Sql, key: string) =>
  (await findTeacher(database, key)) !== null;

let caller = 0;

beforeAll(async () => {
  sql = postgres(await freshDatabase("sidemakker_login_test"), { onnotice: () => {} });
  await newTeacher(sql, EMAIL, PASSWORD);
});
afterAll(() => sql.end());

/** From a new address each time unless one is given. */
const tryToLogIn = (password: string, from = `caller-${caller++}`) =>
  logIn(sql, { email: EMAIL, password }, from, null);

async function newDevice(): Promise<string> {
  const typed = { email: EMAIL, password: PASSWORD };
  return (await logInWithCode(sql, typed, `caller-${caller++}`)).key;
}

test("the right password gives the device a key that is recognised afterwards", async () => {
  const key = await newDevice();
  expect(await isLoggedIn(sql, key)).toBe(true);
});

test("every other password is refused, also one that is far too long", async () => {
  const wrong = ["", "forkert", PASSWORD.toUpperCase(), `${PASSWORD} `, "x".repeat(1_000_000)];
  for (const password of wrong) {
    expect(await tryToLogIn(password), password.slice(0, 40)).toBe("wrong");
  }
});

test("the right password with another email is refused, and takes as long as a wrong password", async () => {
  for (const email of ["", "elev@example.com", "nobody", `${EMAIL}.dk`]) {
    expect(await logIn(sql, { email, password: PASSWORD }, `caller-${caller++}`, null), email).toBe(
      "wrong",
    );
  }
  expect(await fastest(sql, "elev@example.com")).toBeGreaterThan((await fastest(sql)) / 2);
});

test("large letters and spaces around the email don't matter", async () => {
  const typed = { email: " Laerer@Example.com ", password: PASSWORD };
  expect(await logIn(sql, typed, "phone-keyboard", null)).toEqual({
    waiting: expect.stringMatching(/^[\w-]{43}$/),
  });
});

test("å counts as the same letter however the phone writes it", async () => {
  const sea = postgres(await freshDatabase("sidemakker_letters_test"), { onnotice: () => {} });
  await newTeacher(sea, EMAIL, "blåbær på den grønne å".normalize("NFC"));
  expect(
    await logIn(
      sea,
      { email: EMAIL, password: "blåbær på den grønne å".normalize("NFD") },
      "phone",
      null,
    ),
  ).toEqual({ waiting: expect.stringMatching(/^[\w-]{43}$/) });
  await sea.end();
});

async function timeToRefuse(database: postgres.Sql, email: string) {
  const start = performance.now();
  expect(await logIn(database, { email, password: "forkert" }, `caller-${caller++}`, null)).toBe(
    "wrong",
  );
  return performance.now() - start;
}

/** The fastest of three, because something else can always get in the way. */
async function fastest(database: postgres.Sql, email = EMAIL) {
  const times = [];
  for (let i = 0; i < 3; i++) times.push(await timeToRefuse(database, email));
  return Math.min(...times);
}

test("before there is an account nobody gets in, and it takes as long as a wrong password", async () => {
  const empty = postgres(await freshDatabase("sidemakker_no_teacher_test"), { onnotice: () => {} });
  // Without the work it would take a fiftieth of the time, so half leaves room for a busy computer.
  expect(await fastest(empty)).toBeGreaterThan((await fastest(sql)) / 2);
  await empty.end();
});

test("a made-up key is refused, and so is one that is no key at all", async () => {
  for (const key of ["", "x", "A".repeat(43), "x".repeat(100_000)]) {
    expect(await isLoggedIn(sql, key)).toBe(false);
  }
});

test("a device that logs out is refused from then on, and the others stay", async () => {
  const [mine, other] = [await newDevice(), await newDevice()];
  await logOut(sql, mine);
  expect(await isLoggedIn(sql, mine)).toBe(false);
  expect(await isLoggedIn(sql, other)).toBe(true);
});

test("a device is remembered for 30 days after it was used last", async () => {
  const key = await newDevice();
  const passDays = (days: number) =>
    sql`update devices set used_at = used_at - make_interval(days => ${days})`;
  await passDays(29);
  expect(await isLoggedIn(sql, key)).toBe(true);
  // Being used has started the 30 days again.
  await passDays(29);
  expect(await isLoggedIn(sql, key)).toBe(true);
  await passDays(31);
  expect(await isLoggedIn(sql, key)).toBe(false);
});

test("a copy of the database holds neither the password nor a key that opens anything", async () => {
  const key = await newDevice();
  const [teacher] = await sql`select * from teacher`;
  const devices = await sql<{ fingerprint: Buffer }[]>`select * from devices`;
  const copy = JSON.stringify([teacher, devices]);
  expect(copy).not.toContain(PASSWORD);
  for (const { fingerprint } of devices) {
    for (const form of ["hex", "base64", "base64url"] as const) {
      const stolen = fingerprint.toString(form);
      expect(stolen).not.toBe(key);
      expect(await isLoggedIn(sql, stolen)).toBe(false);
    }
  }
  // OWASP asks for at least 19 MiB gone through twice, or 46 MiB gone through once.
  const [, memory, passes] = /^\$argon2id\$v=19\$m=(\d+),t=(\d+),p=1\$/.exec(teacher!.password)!;
  expect(Number(memory)).toBeGreaterThanOrEqual(47_104);
  expect(Number(passes)).toBeGreaterThanOrEqual(1);
});

test("of many passwords at once only two are checked, and the rest are turned away at once", async () => {
  const answers = await Promise.all(Array.from({ length: 50 }, () => tryToLogIn("forkert")));
  expect(answers.filter((answer) => answer === "wrong")).toHaveLength(2);
  expect(answers.filter((answer) => answer === "busy")).toHaveLength(48);
  await newDevice();
});

test("one address can't take both places, so the teacher still gets in from another", async () => {
  const guesses = Array.from({ length: 20 }, () => tryToLogIn("forkert", "one-student"));
  const teacher = tryToLogIn(PASSWORD, "the-teacher");
  expect(await teacher).toEqual({ waiting: expect.stringMatching(/^[\w-]{43}$/) });
  await Promise.all(guesses);
});

test("who guesses is slowed down, but the teacher at the same address gets in", async () => {
  for (let i = 0; i < 10; i++) await tryToLogIn("forkert", "school");
  const start = performance.now();
  const wrong = tryToLogIn("forkert", "school").then(() => performance.now() - start);
  // The wrong one has been looked at by now, and waits for its answer.
  await new Promise((resolve) => setTimeout(resolve, 1_500));
  expect(await tryToLogIn(PASSWORD, "school")).toEqual({
    waiting: expect.stringMatching(/^[\w-]{43}$/),
  });
  expect(await wrong).toBeGreaterThan(2_900);
}, 20_000);

test("a new password logs every device out, and the old one no longer works", async () => {
  const key = await newDevice();
  await setTeacher(sql, EMAIL, "en helt anden lang sætning", null);
  expect(await isLoggedIn(sql, key)).toBe(false);
  expect(await tryToLogIn(PASSWORD)).toBe("wrong");
  await setTeacher(sql, EMAIL, PASSWORD, null);
  await newDevice();
});

test("each teacher is recognised as themselves, and only with their own password", async () => {
  const other = { email: "kollega@example.com", password: "en kollegas egen lange kode" };
  await newTeacher(sql, other.email, other.password);
  const mine = await newDevice();
  const theirs = await logInWithCode(sql, other, `caller-${caller++}`);
  const ids = await sql<{ id: number; email: string }[]>`select id, email from teacher`;
  const idOf = (email: string) => ids.find((teacher) => teacher.email === email)?.id;
  expect(await findTeacher(sql, mine)).toBe(idOf(EMAIL));
  expect(await findTeacher(sql, theirs.key)).toBe(idOf(other.email));
  expect(await findLogin(sql, theirs.key)).toEqual({
    teacherId: idOf(other.email),
    email: other.email,
  });

  const mixed = { email: other.email, password: PASSWORD };
  expect(await logIn(sql, mixed, `caller-${caller++}`, null)).toBe("wrong");

  // A new password for one of them logs nobody else out.
  await setTeacher(sql, other.email, "endnu en lang kode til kollegaen", null);
  expect(await isLoggedIn(sql, theirs.key)).toBe(false);
  expect(await isLoggedIn(sql, mine)).toBe(true);
});

test("a device that belongs to nobody opens nothing", async () => {
  await sql`insert into devices (fingerprint) values (sha256('made by the version before'))`;
  expect(await findTeacher(sql, "made by the version before")).toBe(null);
});

test("someone who logs in with the old password just as it is changed isn't let in", async () => {
  for (let i = 0; i < 5; i++) {
    const typed = { email: EMAIL, password: PASSWORD };
    const { device } = await logInWithCode(sql, typed, `caller-${caller++}`);
    await sql`update teacher set last_step = 0`;
    const [stranger, known] = await Promise.all([
      tryToLogIn(PASSWORD),
      logIn(sql, typed, `caller-${caller++}`, device),
      setTeacher(sql, EMAIL, `nummer ${i} af de nye koder`, null),
    ]);
    if (typeof known !== "string" && "key" in known) {
      expect(await isLoggedIn(sql, known.key)).toBe(false);
    }
    if (typeof stranger !== "string" && "waiting" in stranger) {
      expect(await confirmDevice(sql, stranger.waiting, codeAt(), null)).toBe("late");
    }
    await setTeacher(sql, EMAIL, PASSWORD, null);
  }
});

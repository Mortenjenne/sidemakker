import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import postgres from "postgres";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { freshDatabase } from "../../scripts/fresh-database.mjs";
import { createClass } from "../server/classes";
import { database } from "../server/database";
import { findTeacher, logOut, type TeacherId } from "../server/login";
import { codeAt, logInWithCode, newTeacher } from "../server/new-teacher";
import { publish } from "../server/publish";

const asked = vi.hoisted(() => ({ headers: new Headers() }));
vi.mock("next/headers", () => ({
  headers: async () => asked.headers,
  cookies: async () => new Map(),
}));

const EMAIL = "laerer@example.com";
const COLLEAGUE = "kollega@example.com";
const PASSWORD = "en lang sætning på dansk";
/** What has to work without a login. Everything else is the teacher's, wherever it is. */
const OPEN = [
  "health/route.ts",
  "teacher/login/check/route.ts",
  "teacher/login/code/route.ts",
  "teacher/login/route.tsx",
  "teacher/logout/route.ts",
  "page.tsx",
  "plan/[code]/route.tsx",
];

/** What isn't about a class that somebody has. They have tests of their own. */
const NOT_ABOUT_A_CLASS = [
  "teacher/page.tsx",
  "teacher/api/create-class/route.ts",
  "teacher/classes/new/page.tsx",
];

const src = join(import.meta.dirname, "..");
// Windows writes paths with another slash.
const filesIn = (folder: string) =>
  readdirSync(folder, { recursive: true, encoding: "utf8" }).map((file) =>
    file.replaceAll("\\", "/"),
  );
/** Found by looking, so a new address is tried here without anyone having to remember it. */
const addresses = filesIn(join(src, "app")).filter((file) =>
  /(^|\/)(page|route)\.[jt]sx?$/.test(file),
);

let sql: postgres.Sql;
let newest: string;
let old: string;
/** A colleague who is logged in, and has no classes. */
let colleague: string;
let owner: TeacherId;
/** A published class that is new for each test, because one of the addresses deletes it. */
let mine: { classId: number; className: string };

beforeAll(async () => {
  const url = await freshDatabase("sidemakker_addresses_test");
  vi.stubEnv("DATABASE_URL", url);
  sql = postgres(url, { onnotice: () => {} });
  owner = await newTeacher(sql, EMAIL, PASSWORD);
  await newTeacher(sql, COLLEAGUE, PASSWORD);
  const logInFrom = async (caller: string, email = EMAIL) =>
    (await logInWithCode(sql, { email, password: PASSWORD }, caller)).key;
  old = await logInFrom("old");
  await logOut(sql, old);
  newest = await logInFrom("newest");
  colleague = await logInFrom("colleague", COLLEAGUE);
});
afterAll(() => Promise.all([sql.end(), database().end()]));

beforeEach(async () => {
  const className = `Elm ${randomUUID().slice(0, 8)}`;
  // Fewer than there are seats, because some of the addresses add one.
  const students = Array.from({ length: 20 }, (_, i) => `Elev${i}`);
  const classId = await createClass(sql, owner, { name: className, students });
  if (classId === "taken") throw new Error("The name was free");
  mine = { classId, className };
  const { seats, turn } = (await aboutMyClass()).question;
  await publish(sql, owner, { classId, seats, locked: [], randomized: null, turn });
});

function headersWith(key: string | null) {
  const headers = new Headers({ host: "app.test", origin: "https://app.test" });
  if (key !== null) headers.set("cookie", `other=1; __Host-sidemakker=${key}`);
  return headers;
}

/** A question about my class that every address understands: in the address, as a plan and about a student. */
async function aboutMyClass() {
  const { classId, className } = mine;
  const students = await sql<{ id: string }[]>`
    select id from students where class_id = ${classId} order by name`;
  const [published] = await sql<{ code: string }[]>`
    select code from published where class_id = ${classId}`;
  // Nobody else has this name, however many times we ask.
  const name = `Ny${randomUUID().replace(/[^a-f]/g, "")}`;
  return {
    params: { classId: String(classId) },
    question: {
      classId,
      className,
      seats: Array.from({ length: 24 }, (_, i) => students[i]?.id ?? null),
      locked: [],
      randomized: null,
      turn: { page: randomUUID(), number: 1 },
      studentId: students[0]!.id,
      name,
      student: { id: randomUUID(), name },
      place: 24,
      isLocked: false,
      apart: [students[1]!.id],
      together: [],
      kind: "apart",
      tableVersion: 0,
      pair: [students[0]!.id, students[1]!.id],
      code: published?.code ?? "ABCD2345",
      table: 1,
      to: { x: 125, y: 118 },
    },
  };
}

/** What an address answers: "refused", or anything else. */
async function answerOf(file: string, key: string | null): Promise<string[]> {
  const address = `./${file}`;
  const module = await import(/* @vite-ignore */ address);
  const headers = headersWith(key);
  const { params, question } = await aboutMyClass();
  if (file.endsWith("page.tsx")) {
    asked.headers = headers;
    const page = module.default({
      params: Promise.resolve(params),
      searchParams: Promise.resolve({}),
    });
    return [
      await page.then(
        () => "opened",
        (error: { digest?: string }) => {
          if (error.digest?.endsWith(";404")) return "refused";
          const to = /^NEXT_REDIRECT;\w+;([^;]*)/.exec(error.digest ?? "")?.[1];
          return to ? `sent on to ${to}` : `failed: ${String(error)}`;
        },
      ),
    ];
  }
  const methods = Object.keys(module).filter((name) => /^[A-Z]+$/.test(name));
  expect(methods, file).not.toEqual([]);
  return Promise.all(
    methods.map(async (method) => {
      const body =
        method === "GET" || method === "HEAD"
          ? null
          : JSON.stringify(
              file === "teacher/api/edit-tables/route.ts"
                ? { ...question, kind: "remove" }
                : question,
            );
      headers.set("content-type", "application/json");
      headers.set("content-length", String(body?.length ?? 0));
      const request = new Request("https://app.test/teacher", { method, headers, body });
      const { status } = await module[method](request, { params: Promise.resolve({}) });
      return status === 401 ? "refused" : `answered ${status}`;
    }),
  );
}

test("the addresses are found", () => {
  expect(addresses).toEqual(
    expect.arrayContaining([
      "teacher/classes/[classId]/page.tsx",
      "teacher/api/save-plan/route.ts",
      ...OPEN,
    ]),
  );
});

test.each(addresses.filter((file) => !OPEN.includes(file)))(
  "%s checks the login itself, also if the door was forgotten",
  async (file) => {
    for (const key of [null, "", "A".repeat(43), old]) {
      const answers = await answerOf(file, key);
      expect(answers, `with the key ${key}`).toEqual(answers.map(() => "refused"));
    }
    // And it is the login that decides, not something else that is wrong with the question.
    const allowed = await answerOf(file, newest);
    if (file === "teacher/page.tsx") expect(allowed).toEqual(["sent on to /teacher/classes/1"]);
    else if (file.endsWith("page.tsx")) expect(allowed).toEqual(["opened"]);
    else expect(allowed).not.toContain("refused");
  },
);

/** Everything that is stored about the classes. */
const everything = () => sql`
  select (select jsonb_agg(c order by id) from classes c) as classes,
    (select jsonb_agg(r order by id) from rooms r) as rooms,
    (select jsonb_agg(s order by id) from students s) as students,
    (select jsonb_agg(r order by class_id, one, other) from rules r) as rules,
    (select jsonb_agg(d order by class_id) from drafts d) as drafts,
    (select jsonb_agg(p order by class_id) from published p) as published`;

test.each(addresses.filter((file) => ![...OPEN, ...NOT_ABOUT_A_CLASS].includes(file)))(
  "%s gives a colleague nothing from my class, and changes nothing in it",
  async (file) => {
    // The colleague asks before the owner, so an address that deletes can't hide a mistake.
    const before = await everything();
    for (const answer of await answerOf(file, colleague)) {
      expect(["refused", "answered 404", "answered 409"], answer).toContain(answer);
    }
    expect([...(await everything())]).toEqual([...before]);
    // The owner gets an answer to the same question. An address that doesn't understand it fails
    // here, and then the question above must be made to fit it.
    for (const answer of await answerOf(file, newest)) {
      expect(["opened", "answered 200"], answer).toContain(answer);
    }
  },
);

test("the start page sends a colleague without classes to none of mine", async () => {
  expect(await answerOf("teacher/page.tsx", colleague)).toEqual(["opened"]);
});

test("a colleague who makes a class gets it as their own, and mine stay as they were", async () => {
  const myClasses = () => sql`
    select classes.*, (select jsonb_agg(s order by id) from students s where class_id = classes.id)
    from classes where teacher_id = (select id from teacher where email = ${EMAIL}) order by id`;
  const before = await myClasses();
  const { POST: makeClass } = await import("./teacher/api/create-class/route");
  const body = JSON.stringify({ name: "Eksempel", students: ["Alma"], teacherId: 1, classId: 1 });
  const headers = headersWith(colleague);
  headers.set("content-type", "application/json");
  headers.set("content-length", String(body.length));
  const answer = await makeClass(
    new Request("https://app.test/", { method: "POST", headers, body }),
  );
  expect(answer.status).toBe(200);
  const made: unknown = await answer.json();
  expect([...(await myClasses())]).toEqual([...before]);
  const [theirs] = await sql`
    select email from classes join teacher on teacher.id = teacher_id
    where classes.id = ${made as number}`;
  expect(theirs).toEqual({ email: COLLEAGUE });
});

type Send = (request: Request) => Promise<Response>;

/** Sends a form as a browser does, with the cookies it has. Gives its cookies afterwards. */
async function fill(send: Send, fields: Record<string, string>, cookies: Record<string, string>) {
  const body = new URLSearchParams(fields).toString();
  const cookie = Object.entries(cookies).map((pair) => pair.join("="));
  const headers = new Headers({ host: "app.test", origin: "https://app.test" });
  headers.set("cookie", cookie.join("; "));
  headers.set("content-length", String(body.length));
  const answer = await send(new Request("https://app.test/", { method: "POST", headers, body }));
  const given = answer.headers.getSetCookie();
  const pairs = given.map((text) => /^([^=]+)=([^;]*)/.exec(text)!.slice(1, 3));
  const all = Object.entries({ ...cookies, ...Object.fromEntries(pairs) });
  return {
    to: answer.headers.get("location"),
    given,
    cookies: Object.fromEntries(all.filter(([, value]) => value)) as Record<string, string>,
  };
}
const password = { email: EMAIL, password: PASSWORD, to: "/teacher/classes/2" };
const LOGIN = "__Host-sidemakker";
const KNOWN = "__Host-sidemakker-known";
const WAITING = "__Host-sidemakker-waiting";

test("the forms give cookies that only this address gets, and that no script can read", async () => {
  const { POST: sendPassword } = await import("./teacher/login/check/route");
  const { POST: sendCode } = await import("./teacher/login/code/route");
  await sql`update teacher set last_step = 0`;
  const first = await fill(sendPassword, password, {});
  expect(first.to).toBe("/teacher/classes/2");
  expect(Object.keys(first.cookies)).toEqual([WAITING]);
  expect(first.given[0]).toMatch(
    /^__Host-sidemakker-waiting=[\w-]{43}; Max-Age=600; Path=\/; HttpOnly; SameSite=Lax; Secure$/,
  );
  expect(first.given[1]).toContain("sidemakker-typed=; Max-Age=0;");

  // People write the code as the phone shows it, with a space in the middle.
  const code = codeAt().replace(/^.../, "$& ");
  const second = await fill(sendCode, { code, to: "/teacher/classes/2/students" }, first.cookies);
  expect(second.to).toBe("/teacher/classes/2/students");
  expect(Object.keys(second.cookies)).toEqual([LOGIN, KNOWN]);
  for (const cookie of second.given.slice(0, 2)) {
    expect(cookie).toMatch(
      /=[\w-]{43}; Max-Age=34560000; Path=\/; HttpOnly; SameSite=Lax; Secure$/,
    );
  }
  expect(await findTeacher(sql, second.cookies[LOGIN]!)).not.toBe(null);

  // On a known device the password is enough, and the login it had is taken away.
  const again = await fill(sendPassword, password, second.cookies);
  expect(Object.keys(again.cookies)).toEqual([LOGIN, KNOWN]);
  expect(again.cookies[KNOWN]).toBe(second.cookies[KNOWN]);
  expect(await findTeacher(sql, second.cookies[LOGIN]!)).toBe(null);
  expect(await findTeacher(sql, again.cookies[LOGIN]!)).not.toBe(null);
});

test("the form for the code says what is wrong, and only counts what could be a code", async () => {
  const { POST: sendPassword } = await import("./teacher/login/check/route");
  const { POST: sendCode } = await import("./teacher/login/code/route");
  const { cookies } = await fill(sendPassword, password, {});
  for (const code of ["", "12345", "1234567", "abcdef"]) {
    const answer = await fill(sendCode, { code }, cookies);
    expect(answer.to, code).toBe("/teacher?problem=digits");
    expect(answer.cookies).toEqual(cookies);
  }
  expect([...(await sql`select * from wrong_codes`)]).toEqual([]);

  // This one is right, but a newer one has been used.
  await sql`update teacher set last_step = 2000000000`;
  for (let i = 0; i < 5; i++) {
    const answer = await fill(sendCode, { code: codeAt(), to: "/teacher/classes/2" }, cookies);
    expect(answer.to).toBe("/teacher/classes/2?problem=code");
  }
  await sql`update teacher set last_step = 0`;
  expect((await fill(sendCode, { code: codeAt() }, cookies)).to).toBe("/teacher?problem=pause");

  // Starting over, or coming too late, asks for the password again.
  const back = await fill(sendCode, { again: "yes", to: "/teacher/classes/2" }, cookies);
  expect(back).toMatchObject({ to: "/teacher/classes/2", cookies: {} });
  const late = await fill(sendCode, { code: codeAt() }, { [WAITING]: "A".repeat(43) });
  expect(late).toMatchObject({ to: "/teacher?problem=late", cookies: {} });
  expect((await fill(sendCode, { code: codeAt() }, {})).to).toBe("/teacher?problem=late");
});

test("there is no other way in: a server action can be called through any page", async () => {
  const actions = filesIn(src).filter(
    (file) =>
      /\.tsx?$/.test(file) &&
      !/\.(test|db)\.ts$/.test(file) &&
      /["']use server["']/.test(readFileSync(join(src, file), "utf8")),
  );
  // One that is missing here needs a check of its own, and a test like the one above.
  expect(actions).toEqual(["app/_lib/find-plan.ts"]);
  expect(Object.keys(await import("./_lib/find-plan"))).toEqual(["findPlan"]);
});

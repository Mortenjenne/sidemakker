import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import postgres from "postgres";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { freshDatabase } from "../../../scripts/fresh-database.mjs";
import { setTeacher } from "../../../scripts/teacher.mjs";
import { database } from "../../server/database";
import { findTeacher, logIn, logOut } from "../../server/login";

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
  "laerer/login/check/route.ts",
  "laerer/login/page.tsx",
  "laerer/logout/route.ts",
  "page.tsx",
  "plan/[code]/route.tsx",
];

const src = join(import.meta.dirname, "../..");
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

beforeAll(async () => {
  const url = await freshDatabase("sidemakker_addresses_test");
  vi.stubEnv("DATABASE_URL", url);
  sql = postgres(url, { onnotice: () => {} });
  await setTeacher(sql, EMAIL, PASSWORD);
  await setTeacher(sql, COLLEAGUE, PASSWORD);
  const logInFrom = async (caller: string, email = EMAIL) => {
    const answer = await logIn(sql, { email, password: PASSWORD }, caller);
    if (typeof answer === "string") throw new Error(`The right password gave ${answer}`);
    return answer.key;
  };
  old = await logInFrom("old");
  await logOut(sql, old);
  newest = await logInFrom("newest");
  colleague = await logInFrom("colleague", COLLEAGUE);
});
afterAll(() => Promise.all([sql.end(), database().end()]));

function headersWith(key: string | null) {
  const headers = new Headers({ host: "app.test", origin: "https://app.test" });
  if (key !== null) headers.set("cookie", `other=1; __Host-sidemakker=${key}`);
  return headers;
}

/** A question about class 1 that every address understands: in the address, and as a plan. */
const aboutClassOne = () => ({
  search: { klasse: "1" },
  plan: { classId: 1, seats: Array(24).fill(null), turn: { page: randomUUID(), number: 1 } },
});

/** What an address answers: "refused", or anything else. */
async function answerOf(file: string, key: string | null): Promise<string[]> {
  const address = `../${file}`;
  const module = await import(/* @vite-ignore */ address);
  const headers = headersWith(key);
  const { search, plan } = aboutClassOne();
  if (file.endsWith("page.tsx")) {
    asked.headers = headers;
    const page = module.default({
      params: Promise.resolve({}),
      searchParams: Promise.resolve(search),
    });
    return [
      await page.then(
        () => "opened",
        (error: { digest?: string }) =>
          error.digest?.endsWith(";404") ? "refused" : `failed: ${String(error)}`,
      ),
    ];
  }
  const methods = Object.keys(module).filter((name) => /^[A-Z]+$/.test(name));
  expect(methods, file).not.toEqual([]);
  return Promise.all(
    methods.map(async (method) => {
      const body = method === "GET" || method === "HEAD" ? null : JSON.stringify(plan);
      headers.set("content-type", "application/json");
      headers.set("content-length", String(body?.length ?? 0));
      const request = new Request("https://app.test/laerer?klasse=1", { method, headers, body });
      const { status } = await module[method](request, { params: Promise.resolve({}) });
      return status === 401 ? "refused" : `answered ${status}`;
    }),
  );
}

test("the addresses are found", () => {
  expect(addresses).toEqual(
    expect.arrayContaining(["laerer/page.tsx", "laerer/gem/route.ts", ...OPEN]),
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
    if (file.endsWith("page.tsx")) expect(allowed).toEqual(["opened"]);
    else expect(allowed).not.toContain("refused");
  },
);

/** Everything that is stored about the classes. */
const everything = () => sql`
  select (select jsonb_agg(c order by id) from classes c) as classes,
    (select jsonb_agg(d order by class_id) from drafts d) as drafts,
    (select jsonb_agg(p order by class_id) from published p) as published`;

test.each(addresses.filter((file) => !OPEN.includes(file)))(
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

test("the form gives a cookie that only this address gets, and that no script can read", async () => {
  const { POST: send } = await import("./login/check/route");
  const headers = headersWith(null);
  const body = new URLSearchParams({ email: EMAIL, password: PASSWORD, klasse: "2" }).toString();
  headers.set("content-length", String(body.length));
  const answer = await send(new Request("https://app.test/", { method: "POST", headers, body }));
  expect(answer.headers.get("location")).toBe("/laerer?klasse=2");
  const [key, typed] = answer.headers.getSetCookie();
  expect(typed).toContain("sidemakker-typed=; Max-Age=0;");
  expect(key).toMatch(
    /^__Host-sidemakker=[\w-]{43}; Max-Age=34560000; Path=\/; HttpOnly; SameSite=Lax; Secure$/,
  );
});

test("logging in again on the same device takes its old key away", async () => {
  const { POST: send } = await import("./login/check/route");
  const logInWith = async (key: string | null) => {
    const headers = headersWith(key);
    const body = new URLSearchParams({ email: EMAIL, password: PASSWORD }).toString();
    headers.set("content-length", String(body.length));
    const answer = await send(new Request("https://app.test/", { method: "POST", headers, body }));
    return /^__Host-sidemakker=([^;]+)/.exec(answer.headers.getSetCookie()[0]!)![1]!;
  };
  const first = await logInWith(null);
  const second = await logInWith(first);
  expect(await findTeacher(sql, first)).toBe(null);
  expect(await findTeacher(sql, second)).not.toBe(null);
});

test("there is no other way in: a server action can be called through any page", async () => {
  const actions = filesIn(src).filter(
    (file) =>
      /\.tsx?$/.test(file) &&
      !/\.(test|db)\.ts$/.test(file) &&
      /["']use server["']/.test(readFileSync(join(src, file), "utf8")),
  );
  // One that is missing here needs a check of its own, and a test like the one above.
  expect(actions).toEqual(["app/find-plan.ts"]);
  expect(Object.keys(await import("../find-plan"))).toEqual(["findPlan"]);
});

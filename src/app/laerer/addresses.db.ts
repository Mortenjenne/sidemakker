import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import postgres from "postgres";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { freshDatabase } from "../../../scripts/fresh-database.mjs";
import { setTeacher } from "../../../scripts/teacher.mjs";
import { database } from "../../server/database";
import { logIn, logOut } from "../../server/login";

const asked = vi.hoisted(() => ({ headers: new Headers() }));
vi.mock("next/headers", () => ({ headers: async () => asked.headers }));

const EMAIL = "laerer@example.com";
const PASSWORD = "en lang sætning på dansk";
/** What has to work without a login: the login page, and logging in and out. */
const OPEN = ["login/check/route.ts", "login/page.tsx", "logout/route.ts"];

const app = join(import.meta.dirname, "..");
// Windows writes paths with another slash.
const filesIn = (folder: string) =>
  readdirSync(folder, { recursive: true, encoding: "utf8" }).map((file) =>
    file.replaceAll("\\", "/"),
  );
/** Found by looking, so a new address is tried here without anyone having to remember it. */
const addresses = filesIn(import.meta.dirname).filter((file) =>
  /(^|\/)(page|route)\.tsx?$/.test(file),
);

let sql: postgres.Sql;
let newest: string;
let old: string;

beforeAll(async () => {
  const url = await freshDatabase("sidemakker_addresses_test");
  vi.stubEnv("DATABASE_URL", url);
  sql = postgres(url, { onnotice: () => {} });
  await setTeacher(sql, EMAIL, PASSWORD);
  const logInFrom = async (caller: string) => {
    const key = await logIn(sql, { email: EMAIL, password: PASSWORD }, caller);
    if (!key) throw new Error("The right password was refused");
    return key;
  };
  old = await logInFrom("old");
  await logOut(sql, old);
  newest = await logInFrom("newest");
});
afterAll(() => Promise.all([sql.end(), database().end()]));

function headersWith(key: string | null) {
  const headers = new Headers({ host: "app.test", origin: "https://app.test" });
  if (key !== null) headers.set("cookie", `other=1; __Host-sidemakker=${key}`);
  return headers;
}

/** What an address answers: "refused", or anything else. */
async function answerOf(file: string, key: string | null): Promise<string[]> {
  const address = `./${file}`;
  const module = await import(/* @vite-ignore */ address);
  const headers = headersWith(key);
  if (file.endsWith("page.tsx")) {
    asked.headers = headers;
    const page = module.default({ params: Promise.resolve({}), searchParams: Promise.resolve({}) });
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
      const body = method === "GET" || method === "HEAD" ? null : "{}";
      const request = new Request("https://app.test/laerer", { method, headers, body });
      const { status } = await module[method](request, { params: Promise.resolve({}) });
      return status === 401 ? "refused" : `answered ${status}`;
    }),
  );
}

test("the addresses are found", () => {
  expect(addresses).toEqual(expect.arrayContaining(["page.tsx", "gem/route.ts", ...OPEN]));
});

test.each(addresses.filter((file) => !OPEN.includes(file)))(
  "%s checks the login itself, also if the door was forgotten",
  async (file) => {
    for (const key of [null, "", "A".repeat(43), old]) {
      const answers = await answerOf(file, key);
      expect(answers, `with the key ${key}`).toEqual(answers.map(() => "refused"));
    }
    // And it is the login that decides, not something else that is wrong with the question.
    expect(await answerOf(file, newest)).not.toContain("refused");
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

test("there is no other way in: a server action can be called through any page", () => {
  const actions = filesIn(app).filter(
    (file) =>
      /\.tsx?$/.test(file) &&
      !/\.(test|db)\.ts$/.test(file) &&
      /["']use server["']/.test(readFileSync(join(app, file), "utf8")),
  );
  // One that is missing here needs a check of its own, and a test like the one above.
  expect(actions).toEqual(["find-plan.ts"]);
});

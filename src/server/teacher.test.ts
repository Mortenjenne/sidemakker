import { NextRequest } from "next/server";
import { beforeEach, expect, test, vi } from "vitest";
import { POST as logIn } from "../app/teacher/login/check/route";
import { GET as showLogin } from "../app/teacher/login/route";
import { POST as sendCode } from "../app/teacher/login/code/route";
import { POST as save } from "../app/teacher/api/save-plan/route";
import { POST as logOut } from "../app/teacher/logout/route";
import { proxy } from "../proxy";
import config from "../../next.config";

// The email that was typed before. Next.js only gives cookies while it runs.
vi.mock("next/headers", () => ({ cookies: async () => new Map() }));

// Nobody listens there, so this is a database that doesn't answer.
vi.stubEnv("DATABASE_URL", "postgres://nobody@127.0.0.1:1/nothing");
const log = vi.spyOn(console, "error").mockImplementation(() => {});
beforeEach(() => log.mockClear());

const KEY = "A".repeat(43);
const EMAIL = "laerer@example.com";
const PASSWORD = "en lang sætning på dansk";

function sent(path: string, more: Record<string, string> = {}, body = "") {
  const headers = {
    host: "app.test",
    origin: "https://app.test",
    "content-length": String(Buffer.byteLength(body)),
    "content-type": "application/x-www-form-urlencoded",
    cookie: `__Host-sidemakker=${KEY}`,
    ...more,
  };
  return new NextRequest(`https://app.test${path}`, { method: "POST", headers, body });
}
const form = (fields: Record<string, string>) => new URLSearchParams(fields).toString();

test("a form sent from another site can't log anyone in or out", async () => {
  const body = form({ email: EMAIL, password: PASSWORD });
  for (const origin of ["https://evil.test", "https://app.test.evil.test", "null", "app.test"]) {
    for (const post of [logIn, sendCode, logOut]) {
      const answer = await post(sent("/teacher/login/check", { origin }, body));
      expect(answer.status, origin).toBe(403);
      expect(answer.headers.get("set-cookie")).toBe(null);
    }
  }
  const unknown = sent("/teacher/login/check", {}, body);
  unknown.headers.delete("origin");
  expect((await logIn(unknown)).status).toBe(403);
});

/** What the door passes on to the login page, which is shown instead. */
function toldByDoor({ headers }: Response) {
  expect(headers.get("x-middleware-rewrite")).toBe("https://app.test/teacher/login");
  return headers.get("x-middleware-request-x-from-the-door");
}

test("when the database doesn't answer nobody gets in, and is told so", async () => {
  const body = form({ email: EMAIL, password: PASSWORD, to: "/teacher/classes/2" });
  const answer = await logIn(sent("/teacher/login/check", {}, body));
  expect(answer.headers.get("location")).toBe("/teacher/classes/2?problem=failed");
  // The email is kept for the next try, but never in the address, and the password not at all.
  expect(answer.headers.getSetCookie()).toEqual([
    "sidemakker-typed=laerer%40example.com; Max-Age=300; Path=/teacher; HttpOnly; SameSite=Lax; Secure",
  ]);

  const json = { "content-type": "application/json" };
  expect((await save(sent("/teacher/api/save-plan", json, "{}"))).status).toBe(503);
  expect((await proxy(sent("/teacher/api/save-plan", json, "{}"))).status).toBe(503);
  const headers = { cookie: `__Host-sidemakker=${KEY}` };
  const page = await proxy(new NextRequest("https://app.test/teacher/classes/2", { headers }));
  expect(page.status).toBe(503);
  expect(toldByDoor(page)).toBe("to=%2Fteacher%2Fclasses%2F2&problem=failed");
  const logged = JSON.stringify(log.mock.calls);
  expect(logged).toContain("ECONNREFUSED");
  for (const secret of [EMAIL, PASSWORD, KEY, "127.0.0.1"]) expect(logged).not.toContain(secret);
});

test("a code isn't let through when the database doesn't answer, and never ends up in the log", async () => {
  const cookie = `__Host-sidemakker-waiting=${KEY}`;
  const answer = await sendCode(sent("/teacher/login/code", { cookie }, form({ code: "123456" })));
  expect(answer.headers.get("location")).toBe("/teacher?problem=failed");
  expect(answer.headers.get("set-cookie")).toBe(null);
  const logged = JSON.stringify(log.mock.calls);
  expect(logged).toContain("Checking a code");
  for (const secret of ["123456", KEY]) expect(logged).not.toContain(secret);
});

test("the key leaves the device also when the database doesn't answer", async () => {
  const answer = await logOut(sent("/teacher/logout"));
  expect(answer.status).toBe(303);
  expect(answer.headers.get("set-cookie")).toContain("__Host-sidemakker=; Max-Age=0;");
});

test("without HTTPS the cookie is only less safe when the settings say so", async () => {
  const plain = { "x-forwarded-proto": "http" };
  const cookie = async () =>
    (await logOut(sent("/teacher/logout", plain))).headers.get("set-cookie");
  expect(await cookie()).toMatch(/^__Host-sidemakker=;.*; Secure$/);
  vi.stubEnv("ALLOW_HTTP", "yes");
  expect(await cookie()).toMatch(/^sidemakker=;/);
  vi.stubEnv("ALLOW_HTTP", "");
});

test("Next.js keeps no more of a request in memory than a plan can fill", () => {
  expect(config.experimental?.proxyClientMaxBodySize).toBeLessThanOrEqual(20_000);
});

test("the form only leads on to the teacher's page, whatever it asks for", async () => {
  for (const to of [
    "//evil.test",
    "https://evil.test",
    "/teacher/classes/1?x=2",
    "/teacher/classes/1234567890",
    "/teacher//evil.test",
    "/teacher/../plan",
    "/teacher/classes/2\n",
    "/teacher/logout",
  ]) {
    const answer = await logIn(sent("/teacher/login/check", {}, form({ to })));
    expect(answer.headers.get("location"), to).toBe("/teacher?problem=empty");
  }
});

test("a form that is far too large is never read", async () => {
  const large = sent("/teacher/login/check", {}, form({ password: "x".repeat(20_000) }));
  const answer = await logIn(large);
  expect(answer.headers.get("location")).toBe("/teacher?problem=wrong");
  expect(large.bodyUsed).toBe(false);
});

test("without a login the door shows the login page, and refuses everything that is sent", async () => {
  const page = await proxy(new NextRequest("https://app.test/teacher/classes/2"));
  expect(page.status).toBe(401);
  expect(toldByDoor(page)).toBe("to=%2Fteacher%2Fclasses%2F2");
  expect((await proxy(sent("/teacher/api/save-plan", { cookie: "" }))).status).toBe(401);
});

test("the addresses from before still ask for a login, and lead on to the same page", async () => {
  // The server's own check asks for the old one, whichever version is running.
  const page = await proxy(new NextRequest("https://app.test/laerer?klasse=2&fane=elever"));
  expect(page.status).toBe(401);
  expect(toldByDoor(page)).toBe("to=%2Fteacher%2Fclasses%2F2%2Fstudents");
  const odd = await proxy(new NextRequest("https://app.test/laerer?klasse=//evil.test"));
  expect(toldByDoor(odd)).toBe("to=%2Fteacher");
});

const show = (told: string, cookie = "") =>
  showLogin(new Request("https://app.test/", { headers: { "x-from-the-door": told, cookie } }));

test("the login page is finished HTML without any script, and remembers the page asked for", async () => {
  const page = await show("to=%2Fteacher%2Fclasses%2F2&problem=wrong");
  expect(page.status).toBe(401);
  expect(page.headers.get("cache-control")).toBe("no-store");
  const html = await page.text();
  expect(html).toContain('<input type="hidden" name="to" value="/teacher/classes/2"/>');
  expect(html).toContain("passer ikke sammen");
  expect(html).not.toContain("<script");

  expect((await show("problem=failed")).status).toBe(503);
  // Anyone can send the header themselves.
  const odd = await (await show("to=%2F%2Fevil.test&problem=%3Cscript%3E")).text();
  expect(odd).not.toMatch(/evil|<script|<p role="alert"/);
  expect(await (await show("", `__Host-sidemakker-waiting=${KEY}`)).text()).toContain(
    "Er det dig?",
  );
});

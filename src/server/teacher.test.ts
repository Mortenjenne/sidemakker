import { NextRequest } from "next/server";
import { beforeEach, expect, test, vi } from "vitest";
import { POST as logIn } from "../app/laerer/login/check/route";
import { POST as sendCode } from "../app/laerer/login/code/route";
import { POST as save } from "../app/laerer/gem/route";
import { POST as logOut } from "../app/laerer/logout/route";
import { proxy } from "../proxy";
import config from "../../next.config";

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
      const answer = await post(sent("/laerer/login/check", { origin }, body));
      expect(answer.status, origin).toBe(403);
      expect(answer.headers.get("set-cookie")).toBe(null);
    }
  }
  const unknown = sent("/laerer/login/check", {}, body);
  unknown.headers.delete("origin");
  expect((await logIn(unknown)).status).toBe(403);
});

test("when the database doesn't answer nobody gets in, and is told so", async () => {
  const body = form({ email: EMAIL, password: PASSWORD, klasse: "2" });
  const answer = await logIn(sent("/laerer/login/check", {}, body));
  expect(answer.headers.get("location")).toBe("/laerer?klasse=2&problem=failed");
  // The email is kept for the next try, but never in the address, and the password not at all.
  expect(answer.headers.getSetCookie()).toEqual([
    "sidemakker-typed=laerer%40example.com; Max-Age=300; Path=/laerer; HttpOnly; SameSite=Lax; Secure",
  ]);

  const json = { "content-type": "application/json" };
  expect((await save(sent("/laerer/gem", json, "{}"))).status).toBe(503);
  expect((await proxy(sent("/laerer/gem", json, "{}"))).status).toBe(503);
  const headers = { cookie: `__Host-sidemakker=${KEY}` };
  const page = await proxy(new NextRequest("https://app.test/laerer?klasse=2", { headers }));
  expect(page.status).toBe(503);
  expect(page.headers.get("x-middleware-rewrite")).toBe(
    "https://app.test/laerer/login?klasse=2&problem=failed",
  );
  const logged = JSON.stringify(log.mock.calls);
  expect(logged).toContain("ECONNREFUSED");
  for (const secret of [EMAIL, PASSWORD, KEY, "127.0.0.1"]) expect(logged).not.toContain(secret);
});

test("a code isn't let through when the database doesn't answer, and never ends up in the log", async () => {
  const cookie = `__Host-sidemakker-waiting=${KEY}`;
  const answer = await sendCode(sent("/laerer/login/code", { cookie }, form({ code: "123456" })));
  expect(answer.headers.get("location")).toBe("/laerer?problem=failed");
  expect(answer.headers.get("set-cookie")).toBe(null);
  const logged = JSON.stringify(log.mock.calls);
  expect(logged).toContain("Checking a code");
  for (const secret of ["123456", KEY]) expect(logged).not.toContain(secret);
});

test("the key leaves the device also when the database doesn't answer", async () => {
  const answer = await logOut(sent("/laerer/logout"));
  expect(answer.status).toBe(303);
  expect(answer.headers.get("set-cookie")).toContain("__Host-sidemakker=; Max-Age=0;");
});

test("without HTTPS the cookie is only less safe when the settings say so", async () => {
  const plain = { "x-forwarded-proto": "http" };
  const cookie = async () =>
    (await logOut(sent("/laerer/logout", plain))).headers.get("set-cookie");
  expect(await cookie()).toMatch(/^__Host-sidemakker=;.*; Secure$/);
  vi.stubEnv("ALLOW_HTTP", "yes");
  expect(await cookie()).toMatch(/^sidemakker=;/);
  vi.stubEnv("ALLOW_HTTP", "");
});

test("Next.js keeps no more of a request in memory than a plan can fill", () => {
  expect(config.experimental?.proxyClientMaxBodySize).toBeLessThanOrEqual(20_000);
});

test("the form only leads on to the teacher's page, whatever it asks for", async () => {
  for (const klasse of ["//evil.test", "https://evil.test", "1&x=2", "1234567890"]) {
    const answer = await logIn(sent("/laerer/login/check", {}, form({ klasse })));
    expect(answer.headers.get("location"), klasse).toBe("/laerer?problem=empty");
  }
});

test("a form that is far too large is never read", async () => {
  const large = sent("/laerer/login/check", {}, form({ password: "x".repeat(20_000) }));
  const answer = await logIn(large);
  expect(answer.headers.get("location")).toBe("/laerer?problem=wrong");
  expect(large.bodyUsed).toBe(false);
});

test("without a login the door shows the login page, and refuses everything that is sent", async () => {
  const page = await proxy(new NextRequest("https://app.test/laerer?klasse=2"));
  expect(page.status).toBe(401);
  expect(page.headers.get("x-middleware-rewrite")).toBe("https://app.test/laerer/login?klasse=2");
  expect((await proxy(sent("/laerer/gem", { cookie: "" }))).status).toBe(401);
});

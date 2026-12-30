import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { isTeacher, teacherEntry } from "./teacher";

const PASSWORD = "en lang sætning: med kolon";
let caller = 0;

/** What a browser sends, from a new address each time unless one is given. */
function visit(password?: string, from = `caller-${caller++}`) {
  const headers = new Headers({ "x-forwarded-for": from });
  if (password !== undefined) {
    const sent = Buffer.from(`anyone:${password}`, "utf8").toString("base64");
    headers.set("authorization", `Basic ${sent}`);
  }
  return headers;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubEnv("TEACHER_PASSWORD", PASSWORD);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

test("the right password opens the door, with any name", async () => {
  expect(await teacherEntry(visit(PASSWORD))).toBe("yes");
  expect(await isTeacher(visit(PASSWORD))).toBe(true);
});

test("everything else is refused", async () => {
  for (const wrong of ["", "forkert", PASSWORD.toUpperCase(), `${PASSWORD} `]) {
    expect(await teacherEntry(visit(wrong)), wrong).toBe("no");
  }
  expect(await teacherEntry(visit())).toBe("no");
  for (const odd of ["Bearer x", "Basic", "Basic !!!", "Basic bm9jb2xvbg=="]) {
    expect(await teacherEntry(new Headers({ authorization: odd })), odd).toBe("no");
  }
});

test("without a password in the settings the page is closed, also for an empty one", async () => {
  vi.stubEnv("TEACHER_PASSWORD", "");
  expect(await teacherEntry(visit(""))).toBe("closed");
  expect(await isTeacher(visit(""))).toBe(false);
  // One that is short enough to be found by trying is as bad as none.
  vi.stubEnv("TEACHER_PASSWORD", "nitten tegn er kort");
  expect(await teacherEntry(visit("nitten tegn er kort"))).toBe("closed");
});

test("someone who guesses is slowed down, but the teacher at the same address gets in", async () => {
  for (let i = 0; i < 10; i++) await teacherEntry(visit("forkert", "school"));
  const answered = vi.fn();
  void teacherEntry(visit("forkert", "school")).then(answered);
  await vi.advanceTimersByTimeAsync(2_900);
  expect(answered).not.toHaveBeenCalled();
  expect(await teacherEntry(visit(PASSWORD, "school"))).toBe("yes");
});

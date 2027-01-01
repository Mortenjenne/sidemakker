import { expect, test } from "vitest";
import { lockKey, newKey, stepOf, unlockKey } from "./phone";

/** "12345678901234567890", the key in the standard's own examples (RFC 6238, appendix B). */
const KEY = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
const PASSWORD = "only for tests, and long enough to be used";

test("the codes are the ones in the standard's own examples", () => {
  // It shows eight digits. Six are the last six of them.
  const examples: [number, string][] = [
    [59, "287082"],
    [1111111109, "081804"],
    [1111111111, "050471"],
    [1234567890, "005924"],
    [2000000000, "279037"],
    [20000000000, "353130"],
  ];
  for (const [seconds, code] of examples) {
    expect(stepOf(KEY, code, seconds * 1_000), code).toBe(Math.floor(seconds / 30));
  }
});

/** Types one of the examples so many seconds too late. */
const late = (seconds: number) => stepOf(KEY, "005924", (1234567890 + seconds) * 1_000);

test("the codes just before and after are accepted, and no others", () => {
  // The example is right at the start of its half minute.
  const step = 41152263;
  expect([late(-31), late(-30), late(0), late(59), late(60)]).toEqual([
    null,
    step,
    step,
    step,
    null,
  ]);
});

test("what isn't six digits is never a code", () => {
  for (const typed of ["", "5924", "0005924", "00592x", "٠٠٥٩٢٤", "005924\n"]) {
    expect(stepOf(KEY, typed, 1234567890_000), typed).toBe(null);
  }
});

test("a key is locked differently each time, and only opens with the same password", () => {
  const key = newKey();
  expect(key).toMatch(/^[A-Z2-7]{32}$/);
  expect(newKey()).not.toBe(key);
  const locked = lockKey(key, PASSWORD);
  expect(locked).not.toContain(key);
  expect(lockKey(key, PASSWORD)).not.toBe(locked);
  expect(unlockKey(locked, PASSWORD)).toBe(key);
  expect(() => unlockKey(locked, `${PASSWORD}!`)).toThrow();
  const changed = locked.slice(0, -2) + (locked.at(-2) === "A" ? "B" : "A") + locked.at(-1);
  expect(() => unlockKey(changed, PASSWORD)).toThrow();
});

test("without a long password in the settings nothing is locked or opened", () => {
  for (const password of [undefined, "", "too short"]) {
    expect(() => lockKey(KEY, password)).toThrow("PHONE_PASSWORD");
  }
});

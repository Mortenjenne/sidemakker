import { afterEach, expect, test, vi } from "vitest";
import { inTime } from "./database";

afterEach(() => void vi.useRealTimers());

test("gives up on a database that has gone silent, before the browser gives up on us", async () => {
  vi.useFakeTimers();
  const answer = expect(inTime(new Promise(() => {}))).rejects.toThrow("in time");
  await vi.advanceTimersByTimeAsync(9_000);
  await answer;
});

test("passes on the answer, and what went wrong", async () => {
  expect(await inTime(Promise.resolve(7))).toBe(7);
  await expect(inTime(Promise.reject(new Error("broken")))).rejects.toThrow("broken");
});

import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { findPublishedPlan } from "./published-plan";

const { studentDatabase } = vi.hoisted(() => ({
  studentDatabase: vi.fn(() => async () => [] as unknown[]),
}));
vi.mock("./database", () => ({
  inTime: <T>(asked: Promise<T>) => asked,
  studentDatabase,
  database: () => {
    throw new Error("The student page must not use the teacher's connection");
  },
}));

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const calledFrom = (value: string) => new Headers({ "x-forwarded-for": value });

test("the student page asks with its own database user", async () => {
  studentDatabase.mockClear();
  expect(await findPublishedPlan("abcd 2345", calledFrom("asker"))).toBe(null);
  expect(studentDatabase).toHaveBeenCalledTimes(1);
});

test("something that can't be a code never reaches the database, and doesn't count", async () => {
  studentDatabase.mockClear();
  for (let i = 0; i < 60; i++) await findPublishedPlan("forkert", calledFrom("mistyper"));
  expect(studentDatabase).not.toHaveBeenCalled();
});

test("a made-up address in front doesn't help someone who guesses, and others aren't slowed", async () => {
  for (let i = 0; i < 40; i++) {
    await findPublishedPlan("ABCD2345", calledFrom(`made-up-${i}, guesser`));
  }
  const isAnswered = vi.fn();
  void findPublishedPlan("ABCD2345", calledFrom("new, guesser")).then(isAnswered);
  await vi.advanceTimersByTimeAsync(1_000);
  expect(isAnswered).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(2_000);
  expect(isAnswered).toHaveBeenCalled();

  expect(await findPublishedPlan("ABCD2345", calledFrom("guesser, someone-else"))).toBe(null);
});

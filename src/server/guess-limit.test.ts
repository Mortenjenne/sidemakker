import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { GuessLimit } from "./guess-limit";

const limits = { free: 3, window: 1000, pause: 50, line: 4, penalty: 200 };
const wrong = () => Promise.resolve(null);
const right = () => Promise.resolve("plan");
const broken = () => Promise.reject(new Error("no database"));

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

/** How long an answer takes, and what it is. */
async function timed<T>(answer: Promise<T>) {
  const start = Date.now();
  let end = 0;
  void answer.then(() => (end = Date.now()));
  await vi.runAllTimersAsync();
  return { answer: await answer, took: end - start };
}

async function guessWrong(limit: GuessLimit, times: number, address = "school") {
  for (let i = 0; i < times; i++) await timed(limit.lookUp(address, wrong));
}

test("the first wrong guesses are answered at once", async () => {
  const limit = new GuessLimit(limits);
  for (let i = 0; i < 3; i++) {
    expect(await timed(limit.lookUp("school", wrong))).toEqual({ answer: null, took: 0 });
  }
});

test("after that a wrong guess has to wait, but the right code from the same place doesn't", async () => {
  const limit = new GuessLimit(limits);
  await guessWrong(limit, 3);
  expect((await timed(limit.lookUp("school", wrong))).took).toBe(200);
  expect(await timed(limit.lookUp("school", right))).toEqual({ answer: "plan", took: 0 });
});

test("right codes never count, however many there are", async () => {
  const limit = new GuessLimit(limits);
  for (let i = 0; i < 30; i++) await limit.lookUp("school", right);
  expect((await timed(limit.lookUp("school", wrong))).took).toBe(0);
});

test("many guesses at the same time are taken one by one, and the rest are turned away", async () => {
  const limit = new GuessLimit(limits);
  await guessWrong(limit, 3);
  const find = vi.fn(wrong);
  const answers = Promise.all(Array.from({ length: 10 }, () => limit.lookUp("school", find)));
  await vi.advanceTimersByTimeAsync(60);
  expect(find).toHaveBeenCalledTimes(2);
  await vi.runAllTimersAsync();
  expect((await answers).filter((answer) => answer === "busy")).toHaveLength(6);
  expect(find).toHaveBeenCalledTimes(4);
});

test("a guesser doesn't bother anyone at another address", async () => {
  const limit = new GuessLimit(limits);
  await guessWrong(limit, 5, "guesser");
  expect((await timed(limit.lookUp("home", wrong))).took).toBe(0);
});

test("wrong guesses are forgotten after a while", async () => {
  const limit = new GuessLimit(limits);
  await guessWrong(limit, 3);
  await vi.advanceTimersByTimeAsync(1001);
  expect((await timed(limit.lookUp("school", wrong))).took).toBe(0);
});

test("a lookup that fails gives its place in the line back", async () => {
  const limit = new GuessLimit(limits);
  await guessWrong(limit, 3);
  for (let i = 0; i < 6; i++) {
    const answer = expect(limit.lookUp("school", broken)).rejects.toThrow("no database");
    await vi.runAllTimersAsync();
    await answer;
  }
  expect((await timed(limit.lookUp("school", right))).answer).toBe("plan");
});

test("late wrong guesses count too, so the penalty lasts as long as the guessing", async () => {
  const limit = new GuessLimit({ ...limits, penalty: 600 });
  await guessWrong(limit, 3);
  await guessWrong(limit, 3);
  await vi.advanceTimersByTimeAsync(300);
  expect((await timed(limit.lookUp("school", wrong))).took).toBe(600);
});

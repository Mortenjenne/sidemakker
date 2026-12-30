import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { GuessLimit } from "./guess-limit";

const limits = { free: 3, window: 1000, penalty: 200, waiting: 4 };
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

test("the right code is answered at once in the middle of a flood of guesses", async () => {
  const limit = new GuessLimit(limits);
  for (let i = 0; i < 300; i++) {
    void limit.lookUp("school", wrong);
    await vi.advanceTimersByTimeAsync(3);
    const start = Date.now();
    expect(await limit.lookUp("school", right)).toBe("plan");
    expect(Date.now()).toBe(start);
  }
  await vi.runAllTimersAsync();
});

test("guesses at the same moment are all counted, and too many are turned away", async () => {
  const limit = new GuessLimit(limits);
  const answers = Promise.all(Array.from({ length: 10 }, () => limit.lookUp("school", wrong)));
  await vi.runAllTimersAsync();
  // Three are free, four wait, and three are turned away.
  expect((await answers).filter((answer) => answer === "busy")).toHaveLength(3);
  expect((await timed(limit.lookUp("school", wrong))).took).toBe(200);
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

test("a lookup that fails is not a wrong guess", async () => {
  const limit = new GuessLimit(limits);
  for (let i = 0; i < 6; i++) {
    await expect(limit.lookUp("school", broken)).rejects.toThrow("no database");
  }
  expect((await timed(limit.lookUp("school", wrong))).took).toBe(0);
});

test("the penalty lasts as long as the guessing, also when the first guesses are forgotten", async () => {
  const limit = new GuessLimit({ ...limits, window: 3000, penalty: 600 });
  await guessWrong(limit, 3);
  await guessWrong(limit, 20);
  expect((await timed(limit.lookUp("school", wrong))).took).toBe(600);
});

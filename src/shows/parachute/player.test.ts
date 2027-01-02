import { expect, test } from "vitest";
import { playerOf, type Clock } from "./player";

/** A screen that only shows a new picture when the test says so. */
function madeUpClock() {
  const waiting = new Map<number, (now: number) => void>();
  let id = 0;
  let now = 1000;
  const clock: Clock = {
    request: (next) => {
      waiting.set(++id, next);
      return id;
    },
    cancel: (request) => waiting.delete(request),
  };
  return {
    clock,
    waiting,
    /** Goes on to the next picture, this many milliseconds later. */
    next(milliseconds: number) {
      now += milliseconds;
      const ready = [...waiting.values()];
      waiting.clear();
      for (const one of ready) one(now);
    },
  };
}

function film(length = 2) {
  const screen = madeUpClock();
  const drawn: number[] = [];
  const player = playerOf((t) => drawn.push(t), length, screen.clock);
  return { ...screen, drawn, player };
}

test("the film follows the clock, also when the computer is slow, and ends with its last moment", async () => {
  const { player, next, drawn, waiting } = film();
  const playing = player.play();
  for (const milliseconds of [16, 500, 1000, 900]) next(milliseconds);
  expect(await playing).toBe("ended");
  expect(drawn).toEqual([0, 0.5, 1.5, 2]);
  expect(waiting.size).toBe(0);
});

test("a part of it can be played, and each picture tells how long the one before it was shown", async () => {
  const { player, next, drawn } = film(60);
  const shown: number[] = [];
  const playing = player.play({ from: 15, until: 16, onPicture: (ms) => shown.push(ms) });
  for (const milliseconds of [5, 400, 700]) next(milliseconds);
  expect(await playing).toBe("ended");
  expect(drawn).toEqual([15, 15.4, 16]);
  expect(shown).toEqual([400, 700]);
});

test("skipping goes straight to the last moment", async () => {
  const { player, next, drawn, waiting } = film();
  const playing = player.play();
  next(16);
  player.skip();
  expect(await playing).toBe("skipped");
  expect(drawn).toEqual([0, 2]);
  expect(waiting.size).toBe(0);
});

test("stopping in the middle and playing again leaves nothing running", async () => {
  const { player, next, drawn, waiting } = film();
  const first = player.play();
  next(16);
  next(300);
  player.stop();
  expect(await first).toBe("stopped");
  expect(waiting.size).toBe(0);
  next(300);
  expect(drawn).toEqual([0, 0.3]);

  const again = player.play();
  expect(waiting.size).toBe(1);
  next(16);
  next(2000);
  expect(await again).toBe("ended");
  expect(drawn).toEqual([0, 0.3, 0, 2]);
});

test("only one thing plays at a time", async () => {
  const { player, next, drawn, waiting } = film();
  const first = player.play();
  next(16);
  const second = player.play({ from: 1 });
  expect(await first).toBe("stopped");
  expect(waiting.size).toBe(1);
  next(16);
  expect(drawn).toEqual([0, 1]);
  player.stop();
  expect(await second).toBe("stopped");
});

test("getting ready draws moments from all of it, and ends where the film begins", async () => {
  const { player, next, drawn, waiting } = film(23);
  const ready = player.getReady();
  while (waiting.size > 0) next(16);
  expect(await ready).toBe("ended");
  expect(drawn).toEqual([...Array.from({ length: 24 }, (_, i) => i), 0]);
});

test("what has been ready before only needs a few moments", async () => {
  const { player, next, drawn, waiting } = film(21);
  const ready = player.getReady({ moments: 4 });
  while (waiting.size > 0) next(16);
  expect(await ready).toBe("ended");
  expect(drawn).toEqual([0, 7, 14, 21, 0]);
});

test("a slow computer doesn't get ready forever: after six seconds it begins", async () => {
  const { player, next, drawn, waiting } = film(23);
  const { promise: photographs, resolve } = Promise.withResolvers<void>();
  const ready = player.getReady({}, photographs);
  // Waiting for the photographs says nothing about how fast it draws.
  next(9000);
  resolve();
  await photographs;
  while (waiting.size > 0) next(2500);
  expect(await ready).toBe("ended");
  expect(drawn).toEqual([0, 1, 2, 0]);
});

test("getting ready waits for the photographs, and can be skipped or stopped meanwhile", async () => {
  const { player, next, drawn, waiting } = film(23);
  const { promise: photographs, resolve } = Promise.withResolvers<void>();
  const skipped = player.getReady({}, photographs);
  next(16);
  expect(drawn).toEqual([]);
  player.skip();
  expect(await skipped).toBe("skipped");
  const stopped = player.getReady({}, photographs);
  player.stop();
  expect(await stopped).toBe("stopped");

  const ready = player.getReady({}, photographs);
  resolve();
  await photographs;
  expect(drawn).toEqual([23]);
  while (waiting.size > 0) next(16);
  expect(await ready).toBe("ended");
  expect(drawn.slice(1)).toEqual([...Array.from({ length: 24 }, (_, i) => i), 0]);
});

test("photographs that never come are told after half a minute, instead of waiting forever", async () => {
  const { player, next, drawn, waiting } = film();
  const ready = player.getReady({}, new Promise(() => {}));
  for (const milliseconds of [16, 20_000, 11_000]) next(milliseconds);
  await expect(ready).rejects.toThrow("photographs");
  expect(drawn).toEqual([]);
  expect(waiting.size).toBe(0);
});

test("a photograph that is missing is told, also when nothing has been drawn", async () => {
  const { player, next, waiting } = film();
  const ready = player.getReady({}, Promise.reject(new Error("no bricks")));
  await Promise.resolve();
  next(16);
  await expect(ready).rejects.toThrow("no bricks");
  expect(waiting.size).toBe(0);
});

const broken = () => {
  throw new Error("no graphics card");
};

test("a film that can't be drawn says so, instead of going on forever", async () => {
  const { clock, waiting, next } = madeUpClock();
  const playing = playerOf(broken, 2, clock).play();
  next(16);
  await expect(playing).rejects.toThrow("no graphics card");
  expect(waiting.size).toBe(0);
});

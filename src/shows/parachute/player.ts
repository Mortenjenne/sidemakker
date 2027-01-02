// Plays a film: asks for one picture after the other, and always stops when it is told to. It knows
// nothing about what is drawn, only at which moment.

/** Where the pictures get their time from. Tests have one of their own. */
export type Clock = {
  request(next: (now: number) => void): number;
  cancel(request: number): void;
};

/** "ended" is when it came to its last moment by itself. */
export type Ended = "ended" | "skipped" | "stopped";

type Part = {
  from?: number;
  until?: number;
  /** Is told how many milliseconds the picture before this one was shown. */
  onPicture?: (milliseconds: number) => void;
};

/** How many moments are drawn before the film is played for the first time. */
const MOMENTS = 24;
/** A slow computer begins after this many milliseconds, with fewer of them. The class is waiting. */
const PATIENCE = 6000;
/** Something must be wrong when the photographs take longer than this, in milliseconds. */
const TOO_LONG = 30_000;

const screen: Clock = {
  request: (next) => requestAnimationFrame(next),
  cancel: (request) => cancelAnimationFrame(request),
};

/** Does one thing at a time, once for every picture. */
function runnerOf(clock: Clock) {
  let finish: ((how: Ended) => void) | null = null;

  /** Calls `step` once for every picture, until it says that it was the last one. */
  function run(step: (now: number) => boolean): Promise<Ended> {
    finish?.("stopped");
    const { promise, resolve, reject } = Promise.withResolvers<Ended>();
    let request = 0;
    const mine = (how: Ended) => {
      clock.cancel(request);
      finish = null;
      resolve(how);
    };
    const next = (now: number) => {
      try {
        const isLast = step(now);
        // It can have been stopped while it drew.
        if (finish !== mine) return;
        if (isLast) mine("ended");
        else request = clock.request(next);
      } catch (error) {
        if (finish === mine) finish = null;
        reject(error);
      }
    };
    finish = mine;
    request = clock.request(next);
    return promise;
  }
  return { run, end: (how: Ended) => finish?.(how) };
}

export function playerOf(drawAt: (t: number) => void, length: number, clock = screen) {
  const { run, end } = runnerOf(clock);
  return {
    play({ from = 0, until = length, onPicture }: Part = {}) {
      let start: number | null = null;
      let last: number | null = null;
      return run((now) => {
        start ??= now;
        const t = from + (now - start) / 1000;
        drawAt(Math.min(t, until));
        if (last !== null) onPicture?.(now - last);
        last = now;
        return t >= until;
      });
    },

    /**
     * Draws moments from all of it. The first time something is seen, the computer has to get it ready,
     * and the film would stand still meanwhile. It begins when `photographs` are here, and can be
     * skipped or stopped while it waits for them. A slow computer doesn't get through all of it.
     */
    getReady(
      { from = 0, until = length, moments = MOMENTS }: Part & { moments?: number } = {},
      photographs?: Promise<unknown>,
    ) {
      let i = 0;
      let isWaiting = photographs !== undefined;
      let asked: number | null = null;
      let start: number | null = null;
      let problem: { error: unknown } | null = null;
      photographs?.then(
        () => (isWaiting = false),
        (error: unknown) => (problem = { error }),
      );
      return run((now) => {
        if (problem) throw problem.error;
        asked ??= now;
        if (isWaiting && now - asked > TOO_LONG) throw new Error("The photographs didn't come.");
        if (isWaiting) return false;
        start ??= now;
        const isLast = i === moments || now - start > PATIENCE;
        drawAt(isLast ? from : from + ((until - from) * i) / (moments - 1));
        i++;
        return isLast;
      });
    },

    /** Goes straight to the last moment. */
    skip() {
      drawAt(length);
      end("skipped");
    },

    stop: () => end("stopped"),
  };
}

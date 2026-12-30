const MINUTE = 60_000;

export type Limits = {
  /** So many wrong guesses are free. A whole class mistypes less than this. */
  free: number;
  /** Wrong guesses older than this are forgotten. */
  window: number;
  /** After that, guesses from the address are looked up one at a time, with this pause between. */
  pause: number;
  /** And only so many may stand in line. The rest are turned away. */
  line: number;
  /** A wrong guess also has to wait this long for its answer. */
  penalty: number;
};

const LIMITS: Limits = { free: 40, window: 10 * MINUTE, pause: 20, line: 100, penalty: 2_000 };
/** So that someone with many addresses can't fill up the memory. */
const MOST_ADDRESSES = 10_000;

type Guesser = { wrong: number[]; inLine: number; nextTurn: number };

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Slows down someone who guesses codes. Only wrong guesses count, because a whole class shares the
 * school's one address: a right code from the same address gets its answer almost at once.
 * What really protects the codes is that there are 380 billion of them.
 */
export class GuessLimit {
  readonly #guessers = new Map<string, Guesser>();

  constructor(private readonly limits: Limits = LIMITS) {}

  /** Looks something up on behalf of an address. Gives "busy" if too many are standing in line. */
  async lookUp<Found>(
    address: string,
    find: () => Promise<Found | null>,
  ): Promise<Found | null | "busy"> {
    const guesser = this.#guesserAt(address);
    if (guesser.wrong.length < this.limits.free) return this.#count(guesser, await find());

    if (guesser.inLine >= this.limits.line) return "busy";
    guesser.inLine++;
    let found: Found | null;
    try {
      await this.#turn(guesser);
      found = await find();
    } finally {
      guesser.inLine--;
    }
    if (found === null) await wait(this.limits.penalty);
    return this.#count(guesser, found);
  }

  #count<Found>(guesser: Guesser, found: Found | null) {
    if (found === null) guesser.wrong.push(Date.now());
    return found;
  }

  #turn(guesser: Guesser) {
    const now = Date.now();
    const turn = Math.max(now, guesser.nextTurn);
    guesser.nextTurn = turn + this.limits.pause;
    return wait(turn - now);
  }

  #guesserAt(address: string): Guesser {
    const guesser = this.#guessers.get(address) ?? { wrong: [], inLine: 0, nextTurn: 0 };
    const oldest = Date.now() - this.limits.window;
    guesser.wrong = guesser.wrong.filter((time) => time > oldest).slice(-this.limits.free);
    // The one who was here last goes to the back, so the front is who we can forget.
    this.#guessers.delete(address);
    this.#guessers.set(address, guesser);
    if (this.#guessers.size > MOST_ADDRESSES) {
      this.#guessers.delete(this.#guessers.keys().next().value!);
    }
    return guesser;
  }
}

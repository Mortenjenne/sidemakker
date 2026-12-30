const MINUTE = 60_000;

export type Limits = {
  /** So many wrong guesses are free. A whole class mistypes less than this. */
  free: number;
  /** Wrong guesses older than this are forgotten. */
  window: number;
  /** After that, a wrong guess has to wait this long for its answer. */
  penalty: number;
  /** And only so many may wait at once. The rest are turned away. */
  waiting: number;
};

const LIMITS: Limits = { free: 40, window: 10 * MINUTE, penalty: 2_000, waiting: 100 };
/** So that someone with many addresses can't fill up the memory. */
const MOST_ADDRESSES = 10_000;

type Guesser = { wrong: number[]; waiting: number };

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Slows down someone who guesses codes. A right code is always answered at once, however much
 * someone else guesses, because a whole class shares the school's one address. Only wrong ones wait.
 * What really protects the codes is that there are 380 billion of them.
 */
export class GuessLimit {
  readonly #guessers = new Map<string, Guesser>();

  constructor(private readonly limits: Limits = LIMITS) {}

  /** Looks something up on behalf of an address. Gives "busy" if too many wrong ones are waiting. */
  async lookUp<Found>(
    address: string,
    find: () => Promise<Found | null>,
  ): Promise<Found | null | "busy"> {
    const found = await find();
    if (found !== null) return found;

    // Counted after the lookup, so that many guesses at the same moment are all counted.
    const guesser = this.#guesserAt(address);
    const isTooMany = guesser.wrong.length >= this.limits.free;
    guesser.wrong.push(Date.now());
    if (!isTooMany) return null;
    if (guesser.waiting >= this.limits.waiting) return "busy";
    guesser.waiting++;
    await wait(this.limits.penalty);
    guesser.waiting--;
    return null;
  }

  #guesserAt(address: string): Guesser {
    const guesser = this.#guessers.get(address) ?? { wrong: [], waiting: 0 };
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

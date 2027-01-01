const MINUTE = 60_000;
const MOST = 50;

/**
 * Makes something once for everyone who asks for the same within a minute, such as a whole class.
 * It is found by everything it is made from, so it can never be an old answer. After the minute it
 * is gone, because there can be names in it.
 */
export class Recent {
  readonly #made = new Map<string, string>();

  constructor(private readonly make: (from: string) => string) {}

  get size() {
    return this.#made.size;
  }

  get(from: string): string {
    const known = this.#made.get(from);
    if (known !== undefined) return known;
    const made = this.make(from);
    if (this.#made.size < MOST) {
      this.#made.set(from, made);
      // It must not keep the app running when it is asked to stop.
      setTimeout(() => this.#made.delete(from), MINUTE).unref();
    }
    return made;
  }
}

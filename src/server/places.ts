/** Each password that is checked uses 46 MiB of memory on purpose, and the server is small. */
const PLACES = 3;
/** One place is kept for known devices, so guessing can't keep the teacher out. */
const FOR_STRANGERS = PLACES - 1;

/** Where passwords are checked. Whoever finds no place is turned away before the work starts. */
export class Places {
  /** The addresses of new devices that are being checked right now. */
  readonly #strangers = new Set<string>();
  #known = 0;

  async forKnown<Found>(check: () => Promise<Found>): Promise<Found | "busy"> {
    if (this.#isFull()) return "busy";
    this.#known++;
    return check().finally(() => this.#known--);
  }

  /** One address gets one place, so a guesser can't take them all. */
  async forStranger<Found>(address: string, check: () => Promise<Found>): Promise<Found | "busy"> {
    const isTaken = this.#strangers.has(address) || this.#strangers.size >= FOR_STRANGERS;
    if (isTaken || this.#isFull()) return "busy";
    this.#strangers.add(address);
    return check().finally(() => this.#strangers.delete(address));
  }

  #isFull = () => this.#strangers.size + this.#known >= PLACES;
}

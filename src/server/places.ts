/** Each password that is checked uses 46 MiB of memory on purpose, and the server is small. */
const PLACES = 3;
/** One place is kept for known devices, so guessing can't keep the teacher out. */
const FOR_STRANGERS = PLACES - 1;

/** Where passwords are checked. Whoever finds no place is turned away before the work starts. */
export class Places {
  /** The addresses of new devices that are being checked right now. */
  readonly #strangers = new Set<string>();
  #known = 0;

  /** One address gets one place, so a guesser can't take them all. Null is a known device. */
  async use<Found>(stranger: string | null, check: () => Promise<Found>): Promise<Found | "busy"> {
    if (this.#strangers.size + this.#known >= PLACES) return "busy";
    if (stranger === null) {
      this.#known++;
      return check().finally(() => this.#known--);
    }
    if (this.#strangers.has(stranger) || this.#strangers.size >= FOR_STRANGERS) return "busy";
    this.#strangers.add(stranger);
    return check().finally(() => this.#strangers.delete(stranger));
  }
}

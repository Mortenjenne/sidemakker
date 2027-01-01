/** Each password that is checked uses 46 MiB of memory on purpose, and the server is small. */
const PLACES = 3;
/** One place is kept for known devices, so guessing can't keep the teacher out. */
const FOR_STRANGERS = PLACES - 1;

/** Where passwords are checked. Whoever finds no place is turned away before the work starts. */
export class Places {
  /** The addresses of new devices that are being checked right now. */
  readonly #strangers = new Set<string>();
  /** And the numbers of the known ones. */
  readonly #known = new Set<number>();

  /** One each here too, or a key that someone has copied could be used to take them all. */
  async forKnown<Found>(device: number, check: () => Promise<Found>): Promise<Found | "busy"> {
    if (this.#known.has(device) || this.#isFull()) return "busy";
    this.#known.add(device);
    return check().finally(() => this.#known.delete(device));
  }

  /** One address gets one place, so a guesser can't take them all. */
  async forStranger<Found>(address: string, check: () => Promise<Found>): Promise<Found | "busy"> {
    const isTaken = this.#strangers.has(address) || this.#strangers.size >= FOR_STRANGERS;
    if (isTaken || this.#isFull()) return "busy";
    this.#strangers.add(address);
    return check().finally(() => this.#strangers.delete(address));
  }

  #isFull = () => this.#strangers.size + this.#known.size >= PLACES;
}

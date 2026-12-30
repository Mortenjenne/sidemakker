/**
 * Finds as many pairs as possible among people who can't all be paired with each other.
 *
 * Trying at random can miss the one way that works, and we must never tell a teacher that rules are
 * impossible when they aren't. This is Edmonds' blossom algorithm, which is certain to find the most
 * pairs, and quick. It looks for a chain of people where swapping partners along the way makes
 * room for one more pair. A ring with an odd number of people, a "blossom", is treated as one person.
 *
 * `canPair[a]` are the people a can be paired with. `partners` are pairs to start from, -1 for none.
 * The answer has the same form. Everyone who has a partner at the start has one at the end.
 */
export function mostPairs(
  canPair: readonly (readonly number[])[],
  partners: readonly number[],
): number[] {
  const result = [...partners];
  for (let person = 0; person < result.length; person++) {
    if (result[person] === -1) new Search(canPair, result).addPairFor(person);
  }
  return result;
}

/** One search for a chain that starts with a person without a partner. */
class Search {
  /** The person before in the chain, on the way back to the start. */
  readonly #before: number[];
  /** The first person in the ring that someone belongs to, or the person if there is no ring. */
  readonly #ring: number[];
  readonly #reached: boolean[];
  readonly #queue: number[] = [];

  constructor(
    readonly canPair: readonly (readonly number[])[],
    readonly partners: number[],
  ) {
    this.#before = partners.map(() => -1);
    this.#ring = partners.map((_, person) => person);
    this.#reached = partners.map(() => false);
  }

  addPairFor(start: number) {
    this.#reach(start);
    for (const from of this.#queue) {
      for (const to of this.canPair[from]!) {
        const end = this.#step(start, from, to);
        if (end !== -1) return this.#swapBackFrom(end);
      }
    }
  }

  /** Goes one step further. Gives the person at the end of a chain that works, or -1. */
  #step(start: number, from: number, to: number): number {
    if (this.#ring[from] === this.#ring[to] || this.partners[from] === to) return -1;

    const partner = this.partners[to]!;
    if (to === start || (partner !== -1 && this.#before[partner] !== -1)) {
      this.#closeRing(from, to);
    } else if (this.#before[to] === -1) {
      this.#before[to] = from;
      if (partner === -1) return to;
      this.#reach(partner);
    }
    return -1;
  }

  #reach(person: number) {
    if (this.#reached[person]) return;
    this.#reached[person] = true;
    this.#queue.push(person);
  }

  #closeRing(a: number, b: number) {
    const top = this.#whereTheyMeet(a, b);
    const inRing = new Set<number>();
    this.#markRing(a, top, b, inRing);
    this.#markRing(b, top, a, inRing);
    this.#ring.forEach((ring, person) => {
      if (!inRing.has(ring)) return;
      this.#ring[person] = top;
      this.#reach(person);
    });
  }

  #whereTheyMeet(a: number, b: number): number {
    const above = new Set<number>();
    for (
      let person = this.#ring[a]!;
      ;
      person = this.#ring[this.#before[this.partners[person]!]!]!
    ) {
      above.add(person);
      if (this.partners[person] === -1) break;
    }
    let person = this.#ring[b]!;
    while (!above.has(person)) person = this.#ring[this.#before[this.partners[person]!]!]!;
    return person;
  }

  #markRing(from: number, top: number, next: number, inRing: Set<number>) {
    let person = from;
    let child = next;
    while (this.#ring[person] !== top) {
      const partner = this.partners[person]!;
      inRing.add(this.#ring[person]!);
      inRing.add(this.#ring[partner]!);
      this.#before[person] = child;
      child = partner;
      person = this.#before[partner]!;
    }
  }

  #swapBackFrom(end: number) {
    let person = end;
    while (person !== -1) {
      const before = this.#before[person]!;
      const next = this.partners[before]!;
      this.partners[person] = before;
      this.partners[before] = person;
      person = next;
    }
  }
}

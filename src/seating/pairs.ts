export type StudentId = string;
export type Pair = readonly [StudentId, StudentId];

/** What the teacher has decided. Never to be sent to a student or a show. */
export type Rules = { apart: readonly Pair[]; together: readonly Pair[] };

/** The two kinds of rules, in the order they are shown. */
export const KINDS = ["apart", "together"] as const satisfies (keyof Rules)[];

export const oppositeOf = (kind: keyof Rules) => (kind === "apart" ? "together" : "apart");

/** Seats are a flat list: seats 0 and 1 are table 0, seats 2 and 3 are table 1, and so on. */
export type Seats = readonly (StudentId | null)[];

/** For looking a pair up quickly, no matter who is named first. */
export class PairSet {
  readonly #partners = new Map<StudentId, Set<StudentId>>();

  constructor(pairs: readonly Pair[]) {
    for (const [a, b] of pairs) {
      this.#add(a, b);
      this.#add(b, a);
    }
  }

  #add(from: StudentId, to: StudentId) {
    const known = this.#partners.get(from) ?? new Set();
    this.#partners.set(from, known.add(to));
  }

  has(a: StudentId, b: StudentId): boolean {
    return this.#partners.get(a)?.has(b) ?? false;
  }

  includes(student: StudentId): boolean {
    return this.#partners.has(student);
  }
}

/** The pairs who share a table. */
export function neighbours(seats: Seats): Pair[] {
  const pairs: Pair[] = [];
  for (let i = 0; i + 1 < seats.length; i += 2) {
    const left = seats[i];
    const right = seats[i + 1];
    if (left && right) pairs.push([left, right]);
  }
  return pairs;
}

/** The keep-apart rules this plan breaks. */
export function brokenRules(seats: Seats, apart: readonly Pair[]): Pair[] {
  const sharing = new PairSet(neighbours(seats));
  return apart.filter(([a, b]) => sharing.has(a, b));
}

/** The pairs who should sit together but don't. */
export function splitPairs(seats: Seats, together: readonly Pair[]): Pair[] {
  const sharing = new PairSet(neighbours(seats));
  return together.filter(([a, b]) => !sharing.has(a, b));
}

/**
 * False if two who share a table must not, or if two who must sit together have seats at different
 * tables. Someone who is waiting for a seat breaks nothing yet.
 */
export function followsRules(seats: Seats, { apart, together }: Rules): boolean {
  const seated = together.filter((pair) => pair.every((student) => seats.includes(student)));
  return brokenRules(seats, apart).length === 0 && splitPairs(seats, seated).length === 0;
}

/** Why a new rule can't be added, or null if it can. */
export function ruleProblem(
  kind: keyof Rules,
  [a, b]: Pair,
  rules: Rules,
): "same" | "exists" | "opposite" | "partner" | null {
  const together = new PairSet(rules.together);
  const lists = { apart: new PairSet(rules.apart), together };
  if (a === b) return "same";
  if (lists[kind].has(a, b)) return "exists";
  if (lists[oppositeOf(kind)].has(a, b)) return "opposite";
  if (kind === "together" && (together.includes(a) || together.includes(b))) return "partner";
  return null;
}

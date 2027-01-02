import { mostPairs } from "./matching";
import { neighbours, PairSet, type Pair, type Rules, type StudentId } from "./pairs";

export type Task = {
  students: readonly StudentId[];
  tables: number;
  rules: Rules;
  /** Who shared a table last time. One plan only: with several, the search could take seconds. */
  previous?: readonly Pair[];
  /** Students who keep their seat. */
  locked?: ReadonlyMap<StudentId, number>;
  random?: () => number;
};

export type Arrangement =
  | { ok: true; seats: (StudentId | null)[] }
  | { ok: false; reason: "seats"; missing: number }
  | { ok: false; reason: "rules" };

/** Who can share a table, by the students' numbers in the shuffled class. */
type Choices = {
  /** For each student, everyone they can sit with. */
  fresh: number[][];
  /** Pairs that are allowed, but sat together last time. */
  repeated: [number, number][];
  /** Pairs that must sit together. */
  required: [number, number][];
};

/**
 * Seats everyone at random at as few tables as possible, so at most one sits alone.
 * The rules are always followed. If that can't be done, the answer says so, and it is certain:
 * no way of pairing the class would do. The same neighbours as last time are only allowed when
 * it can't be done without.
 */
export function arrange(task: Task): Arrangement {
  const { tables, random = Math.random } = task;
  if (new Set(task.students).size < task.students.length) {
    throw new Error("The same student is in the class twice");
  }
  const missing = task.students.length - tables * 2;
  if (missing > 0) return { ok: false, reason: "seats", missing };

  checkLocks(task);
  const students = shuffle(task.students, random);
  const lockedSeats = [...(task.locked?.values() ?? [])];
  const tablesInUse = new Set(lockedSeats.map(tableOf)).size;
  const mostTables = Math.max(Math.ceil(students.length / 2), tablesInUse);

  const partners = pairUp(findChoices(task, students), students.length - mostTables, random);
  if (!partners) return { ok: false, reason: "rules" };
  return { ok: true, seats: giveSeats(task, students, partners, random) };
}

/** A lock that can't be right is a mistake in the app, and would make a student disappear. */
function checkLocks({ students, tables, locked }: Task) {
  if (!locked) return;
  const seats = new Set(locked.values());
  const inClass = new Set(students);
  if (seats.size < locked.size) throw new Error("Two students are locked to the same seat");
  for (const [student, seat] of locked) {
    if (!inClass.has(student)) throw new Error("A locked student isn't in the class");
    if (!Number.isInteger(seat) || seat < 0 || seat >= tables * 2) {
      throw new Error("A student is locked to a seat that isn't there");
    }
  }
}

export const tableOf = (seat: number) => Math.floor(seat / 2);
const seatBeside = (seat: number) => seat ^ 1;

function findChoices(task: Task, students: readonly StudentId[]): Choices {
  const { rules, tables } = task;
  const locked = task.locked ?? new Map<StudentId, number>();
  const seatTakenBy: (StudentId | null)[] = Array(tables * 2).fill(null);
  for (const [student, seat] of locked) seatTakenBy[seat] = student;

  const requiredPairs = [...rules.together, ...neighbours(seatTakenBy)];
  const required = new PairSet(requiredPairs);
  const apart = new PairSet(rules.apart);
  const previous = new PairSet(task.previous ?? []);

  const fits = (a: StudentId, b: StudentId) => {
    const seat = locked.get(a);
    const beside = seat === undefined ? null : seatTakenBy[seatBeside(seat)];
    return !beside || beside === b;
  };
  const allowed = (a: StudentId, b: StudentId) => {
    if (apart.has(a, b) || !fits(a, b) || !fits(b, a)) return false;
    if (locked.has(a) && locked.has(b)) return required.has(a, b) && sameTable(locked, a, b);
    return required.has(a, b) || !(required.includes(a) || required.includes(b));
  };

  const fresh: number[][] = students.map(() => []);
  const repeated: [number, number][] = [];
  students.forEach((a, i) => {
    for (let j = i + 1; j < students.length; j++) {
      const b = students[j]!;
      if (!allowed(a, b)) continue;
      if (previous.has(a, b) && !required.has(a, b)) repeated.push([i, j]);
      else {
        fresh[i]!.push(j);
        fresh[j]!.push(i);
      }
    }
  });

  const number = new Map(students.map((student, i) => [student, i]));
  return {
    fresh,
    repeated,
    // Someone who isn't in the class is nobody's partner, so that rule can't be followed.
    required: requiredPairs.map(([a, b]) => [number.get(a) ?? -1, number.get(b) ?? -1]),
  };
}

function sameTable(locked: ReadonlyMap<StudentId, number>, a: StudentId, b: StudentId) {
  return tableOf(locked.get(a)!) === tableOf(locked.get(b)!);
}

/** The partner of each student, -1 for the one who sits alone. Null if it can't be done. */
function pairUp(choices: Choices, pairsNeeded: number, random: () => number): number[] | null {
  const { fresh, repeated, required } = choices;
  const follow = (partners: number[]) =>
    required.every(([a, b]) => a !== -1 && b !== -1 && partners[a] === b);

  // Whoever must sit together can sit with nobody else, so more pairs never pull them apart.
  const start = mostPairs(fresh, pairAtRandom(fresh, random));
  if (!follow(start)) return null;
  return new FewestRepeats(fresh, shuffle(repeated, random), pairsNeeded).from(start);
}

const countPairs = (partners: number[]) => partners.filter((partner) => partner !== -1).length / 2;

/**
 * Finds a way for everyone with as few old neighbours as possible, and is certain that fewer
 * can't be done. Letting one more old pair meet can only make room for one more pair, so a choice
 * that doesn't is a waste. It first looks for a way without waste, then with one, and so on.
 */
class FewestRepeats {
  readonly #canPair: number[][];

  constructor(
    fresh: number[][],
    private readonly repeated: [number, number][],
    private readonly pairsNeeded: number,
  ) {
    this.#canPair = fresh.map((others) => [...others]);
  }

  from(start: number[]): number[] | null {
    if (!this.#canReach(0, start)) return null;
    for (let waste = 0; waste <= this.repeated.length; waste++) {
      const found = this.#search(0, start, waste);
      if (found) return found;
    }
    return null;
  }

  /** Would there be enough if every old pair from here on could meet? If not, stop looking. */
  #canReach(next: number, partners: number[]): boolean {
    const all = this.#canPair.map((others) => [...others]);
    for (const [a, b] of this.repeated.slice(next)) {
      all[a]!.push(b);
      all[b]!.push(a);
    }
    return countPairs(mostPairs(all, partners)) >= this.pairsNeeded;
  }

  #search(next: number, partners: number[], waste: number): number[] | null {
    const missing = this.pairsNeeded - countPairs(partners);
    if (missing <= 0) return partners;
    if (!this.#canReach(next, partners)) return null;
    for (let i = next; i + missing <= this.repeated.length; i++) {
      const [a, b] = this.repeated[i]!;
      this.#canPair[a]!.push(b);
      this.#canPair[b]!.push(a);
      const more = mostPairs(this.#canPair, partners);
      const isWaste = countPairs(more) === countPairs(partners);
      const found =
        isWaste && waste === 0 ? null : this.#search(i + 1, more, isWaste ? waste - 1 : waste);
      if (found) return found;
      this.#canPair[a]!.pop();
      this.#canPair[b]!.pop();
    }
    return null;
  }
}

/** Takes the students one by one and gives each a random partner among those who are left. */
function pairAtRandom(canPair: readonly (readonly number[])[], random: () => number): number[] {
  const partners: number[] = canPair.map(() => -1);
  canPair.forEach((others, student) => {
    if (partners[student] !== -1) return;
    const left = others.filter((other) => partners[other] === -1);
    const chosen = left[Math.floor(random() * left.length)];
    if (chosen === undefined) return;
    partners[student] = chosen;
    partners[chosen] = student;
  });
  return partners;
}

function giveSeats(
  { tables, locked }: Task,
  students: readonly StudentId[],
  partners: readonly number[],
  random: () => number,
): (StudentId | null)[] {
  const seats: (StudentId | null)[] = Array(tables * 2).fill(null);
  for (const [student, seat] of locked ?? []) seats[seat] = student;
  const taken = new Set([...(locked?.values() ?? [])].map(tableOf));
  const free = shuffle(
    [...Array(tables).keys()].filter((table) => !taken.has(table)),
    random,
  );

  // Those who are next to a locked student first, then everyone else at the tables that are left.
  const seated = new Set(locked?.keys());
  const sit = (student: StudentId, seat: number) => {
    seats[seat] = student;
    seated.add(student);
  };
  const partnerOf = (i: number) => students[partners[i]!];

  students.forEach((student, i) => {
    const seat = locked?.get(student);
    const partner = partnerOf(i);
    if (seat !== undefined && partner && !seated.has(partner)) sit(partner, seatBeside(seat));
  });
  students.forEach((student, i) => {
    if (seated.has(student)) return;
    const seat = free.pop()! * 2 + (random() < 0.5 ? 0 : 1);
    sit(student, seat);
    const partner = partnerOf(i);
    if (partner) sit(partner, seatBeside(seat));
  });
  return seats;
}

function shuffle<T>(list: readonly T[], random: () => number): T[] {
  const shuffled = [...list];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
  }
  return shuffled;
}

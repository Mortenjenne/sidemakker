import type { StudentId } from "../../../../../seating/pairs";
import type { Seats } from "../../../../../server/planner";

/** The plan on the teacher's screen. */
export type Plan = {
  seats: Seats;
  /** Those who keep their seat when the rest are randomized. All of them have one. */
  locked: readonly StudentId[];
  /** What chance made, before anyone was moved by hand. Null if the plan was there already. */
  randomized: Seats | null;
  /** The plan before the last change. Only one step is kept. */
  before: Omit<Plan, "before"> | null;
};

/** What can happen to a plan. Chance is decided before it gets here, so this always gives the same. */
export type Change =
  | { type: "seat everyone"; seats: Seats }
  /** To a seat, counted from 0. Whoever sits there gets the student's old seat, or waits if there is none. */
  | { type: "move"; student: StudentId; to: number }
  | { type: "take off"; student: StudentId }
  | { type: "lock"; student: StudentId }
  | { type: "unlock"; student: StudentId }
  | { type: "unlock everyone" }
  | { type: "undo" };

/** The plan as it was saved. Every table in the room has two seats. */
export function openPlan(saved: Seats, locked: readonly StudentId[], tables: number): Plan {
  const seats = Array.from({ length: tables * 2 }, (_, i) => saved[i] ?? null);
  return { seats, locked: onlySeated(locked, seats), randomized: null, before: null };
}

/** Gives the same plan back when there is nothing to change. */
export function changePlan(plan: Plan, change: Change): Plan {
  const { before, ...now } = plan;
  if (change.type === "undo") return before ? { ...before, before: null } : plan;
  const changed = { ...now, ...work(plan, change) };
  if (changed.seats === plan.seats && changed.locked === plan.locked) return plan;
  return { ...changed, locked: onlySeated(changed.locked, changed.seats), before: now };
}

/** The seats that are kept when the rest are randomized. */
export const lockedSeats = ({ seats, locked }: Plan): Map<StudentId, number> =>
  new Map(locked.map((student) => [student, seats.indexOf(student)]));

/** What is new in the plan. Empty when nothing is. */
function work(
  { seats, locked }: Plan,
  change: Exclude<Change, { type: "undo" }>,
): Partial<Omit<Plan, "before">> {
  switch (change.type) {
    case "seat everyone":
      // When all are locked, for example. Then it is the same plan that the students can see.
      if (change.seats.every((student, seat) => student === seats[seat])) return {};
      return { seats: change.seats, randomized: change.seats };
    case "move":
      return moveTo(seats, change.student, change.to);
    case "take off":
      return moveTo(seats, change.student, -1);
    case "lock": {
      const canLock = seats.includes(change.student) && !locked.includes(change.student);
      return canLock ? { locked: [...locked, change.student] } : {};
    }
    case "unlock":
      if (!locked.includes(change.student)) return {};
      return { locked: locked.filter((student) => student !== change.student) };
    case "unlock everyone":
      return locked.length > 0 ? { locked: [] } : {};
  }
}

/** Seat number -1 is the waiting list. */
function moveTo(seats: Seats, mover: StudentId, to: number): { seats?: Seats } {
  const from = seats.indexOf(mover);
  if (from === to) return {};
  const moved = seats.map((student, seat) => {
    if (seat === to) return mover;
    return seat === from ? (seats[to] ?? null) : student;
  });
  return { seats: moved };
}

const onlySeated = (locked: readonly StudentId[], seats: Seats) =>
  locked.filter((student) => seats.includes(student));

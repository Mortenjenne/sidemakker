import type { StudentId } from "../../../../../seating/pairs";
import type { Seats } from "../../../../../server/planner";

/** The plan on the teacher's screen. */
export type Plan = {
  seats: Seats;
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
  | { type: "undo" };

/** The plan as it was saved. Every table in the room has two seats. */
export function openPlan(saved: Seats, tables: number): Plan {
  const seats = Array.from({ length: tables * 2 }, (_, i) => saved[i] ?? null);
  return { seats, randomized: null, before: null };
}

/** Gives the same plan back when there is nothing to change. */
export function changePlan(plan: Plan, change: Change): Plan {
  const { seats, randomized, before } = plan;
  if (change.type === "undo") return before ? { ...before, before: null } : plan;
  const now = { seats, randomized };
  if (change.type === "seat everyone") {
    return { seats: change.seats, randomized: change.seats, before: now };
  }
  const from = seats.indexOf(change.student);
  const to = change.type === "move" ? change.to : -1;
  if (from === to) return plan;
  const moved = seats.map((student, seat) => {
    if (seat === to) return change.student;
    return seat === from ? (seats[to] ?? null) : student;
  });
  return { seats: moved, randomized, before: now };
}

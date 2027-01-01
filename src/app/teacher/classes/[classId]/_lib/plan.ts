import type { Arrangement } from "../../../../../seating/arrange";
import type { Seats } from "../../../../../server/planner";

export type Problem = Extract<Arrangement, { ok: false }>;

/** The plan on the teacher's screen. */
export type Plan = {
  seats: Seats;
  /** Why the last try changed nothing. */
  problem: Problem | null;
};

/** What can happen to a plan. Chance is decided before it gets here, so this always gives the same. */
export type Change = { type: "seat everyone"; result: Arrangement };

/** The plan as it was saved. Every table in the room has two seats. */
export function openPlan(saved: Seats, tables: number): Plan {
  return { seats: Array.from({ length: tables * 2 }, (_, i) => saved[i] ?? null), problem: null };
}

export function changePlan(plan: Plan, { result }: Change): Plan {
  return result.ok ? { seats: result.seats, problem: null } : { ...plan, problem: result };
}

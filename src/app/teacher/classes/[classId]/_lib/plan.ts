import type { Seats } from "../../../../../server/planner";

/** The plan on the teacher's screen. */
export type Plan = {
  seats: Seats;
};

/** What can happen to a plan. Chance is decided before it gets here, so this always gives the same. */
export type Change = { type: "seat everyone"; seats: Seats };

/** The plan as it was saved. Every table in the room has two seats. */
export function openPlan(saved: Seats, tables: number): Plan {
  return { seats: Array.from({ length: tables * 2 }, (_, i) => saved[i] ?? null) };
}

export function changePlan(plan: Plan, { seats }: Change): Plan {
  return { ...plan, seats };
}

"use server";

import * as v from "valibot";
import { database } from "../../server/database";
import { saveDraft } from "../../server/planner";

const Plan = v.object({
  classId: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(999_999_999)),
  seats: v.pipe(v.array(v.nullable(v.pipe(v.string(), v.uuid()))), v.maxLength(200)),
});

/** Anyone can call this with anything, so it is checked here and once more by the database. */
export async function savePlan(input: unknown): Promise<boolean> {
  const plan = v.safeParse(Plan, input);
  return plan.success && saveDraft(database(), plan.output.classId, plan.output.seats);
}

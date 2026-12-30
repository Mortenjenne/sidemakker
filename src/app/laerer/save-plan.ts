"use server";

import { database } from "../../server/database";
import { saveDraft } from "../../server/planner";
import { readPlan } from "./read-plan";

export async function savePlan(input: unknown): Promise<boolean> {
  const plan = readPlan(input);
  return plan !== null && saveDraft(database(), plan.classId, plan.seats);
}

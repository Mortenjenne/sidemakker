"use server";

import { headers } from "next/headers";
import { database } from "../../server/database";
import { logFailure } from "../../server/log";
import { saveDraft } from "../../server/planner";
import { isTeacher } from "../../server/teacher";
import { readPlan } from "./read-plan";

export async function savePlan(input: unknown): Promise<boolean> {
  if (!(await isTeacher(await headers()))) return false;
  const plan = readPlan(input);
  if (!plan) return false;
  return saveDraft(database(), plan.classId, plan.seats).catch((error: unknown) => {
    logFailure("Saving a plan", error);
    return false;
  });
}

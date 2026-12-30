"use server";

import { database } from "../../server/database";
import { logFailure } from "../../server/log";
import { publish } from "../../server/publish";
import { readPlan } from "./read-plan";

/** Makes the plan visible to the students. Gives the class's code, or null if it couldn't be done. */
export async function publishPlan(input: unknown): Promise<string | null> {
  const plan = readPlan(input);
  if (!plan) return null;
  return publish(database(), plan.classId, plan.seats).catch((error: unknown) => {
    logFailure("Publishing a plan", error);
    return null;
  });
}

"use server";

import { readClassCode } from "../server/class-code";

export type Answer = { typed: string; problem: "empty" | "unknown" } | null;

const LONGEST = 40;

/** Anyone can call this with anything, so the form is not to be trusted to be a form. */
export async function findPlan(_before: Answer, form: unknown): Promise<Answer> {
  const field = form instanceof FormData ? form.get("code") : null;
  const typed = typeof field === "string" ? field.slice(0, LONGEST) : "";
  // Teachers can't publish plans yet (ticket 9), so every code is unknown.
  return { typed, problem: readClassCode(typed) ? "unknown" : "empty" };
}

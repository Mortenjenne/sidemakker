"use server";

import { readClassCode } from "../server/class-code";

export type Answer = { typed: string; problem: "empty" | "unknown" } | null;

export async function findPlan(_before: Answer, form: FormData): Promise<Answer> {
  const typed = form.get("code");
  const code = readClassCode(typed);
  // There are no plans yet, so every code is unknown.
  return { typed: typeof typed === "string" ? typed : "", problem: code ? "unknown" : "empty" };
}

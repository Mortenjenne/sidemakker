"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { readClassCode } from "../server/class-code";
import { findPublishedPlan } from "../server/published-plan";

export type Answer = { typed: string; problem: "empty" | "unknown" | "busy" } | null;

const LONGEST = 40;

/** Anyone can call this with anything, so the form is not to be trusted to be a form. */
export async function findPlan(_before: Answer, form: unknown): Promise<Answer> {
  const field = form instanceof FormData ? form.get("code") : null;
  const typed = typeof field === "string" ? field.slice(0, LONGEST) : "";
  const code = readClassCode(typed);
  if (!code) return { typed, problem: "empty" };

  const plan = await findPublishedPlan(code, await headers());
  if (plan === "busy") return { typed, problem: "busy" };
  if (!plan) return { typed, problem: "unknown" };
  redirect(`/plan/${code}`);
}

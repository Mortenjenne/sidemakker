import { inTime } from "../../server/database";
import { logFailure } from "../../server/log";
import type { NewPlan } from "../../server/planner";
import { readPlan } from "./read-plan";

/** Does something with the plan in a request. An error means that nobody knows how it went. */
export async function answerPlan(
  what: string,
  request: Request,
  work: (plan: NewPlan) => Promise<string | boolean | null>,
): Promise<Response> {
  const plan = await readPlan(request);
  if (!plan) return Response.json(null, { status: 400 });
  try {
    const answer = await inTime(work(plan));
    return Response.json(answer, { status: answer ? 200 : 409 });
  } catch (error) {
    logFailure(what, error);
    return Response.json(null, { status: 503 });
  }
}

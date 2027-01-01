import { inTime } from "../../server/database";
import { logFailure } from "../../server/log";
import type { NewPlan } from "../../server/planner";
import type { TeacherId } from "../../server/login";
import { teacherFrom } from "../../server/teacher";
import { readPlan } from "./read-plan";

/**
 * Does something with the plan in a request, if it comes from a teacher. The proxy has checked the
 * login already, and this makes sure that it did. An error means that nobody knows how it went.
 */
export async function answerPlan(
  what: string,
  request: Request,
  work: (teacherId: TeacherId, plan: NewPlan) => Promise<string | boolean | null>,
): Promise<Response> {
  try {
    const teacherId = await teacherFrom(request.headers);
    if (teacherId === null) return Response.json(null, { status: 401 });
    const plan = await readPlan(request);
    if (!plan) return Response.json(null, { status: 400 });
    const answer = await inTime(work(teacherId, plan));
    return Response.json(answer, { status: answer ? 200 : 409 });
  } catch (error) {
    logFailure(what, error);
    return Response.json(null, { status: 503 });
  }
}

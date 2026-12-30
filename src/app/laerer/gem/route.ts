import { database, inTime } from "../../../server/database";
import { saveDraft } from "../../../server/planner";
import { readPlan } from "../read-plan";

/** Saves the teacher's plan. */
export async function POST(request: Request) {
  const plan = await readPlan(request);
  if (!plan) return Response.json(null, { status: 400 });
  const isSaved = await inTime(saveDraft(database(), plan));
  return Response.json(isSaved, { status: isSaved ? 200 : 409 });
}

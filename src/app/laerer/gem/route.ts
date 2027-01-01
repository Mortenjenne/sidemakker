import { database } from "../../../server/database";
import { saveDraft } from "../../../server/planner";
import { answerPlan } from "../answer-plan";

/** Saves the teacher's plan. */
export const POST = (request: Request) =>
  answerPlan("Saving a plan", request, (teacherId, plan) => saveDraft(database(), teacherId, plan));

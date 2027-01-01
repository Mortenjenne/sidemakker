import { database } from "../../../server/database";
import { saveDraft } from "../../../server/planner";
import { answerTeacher } from "../answer-teacher";
import { readPlan } from "../read-plan";

/** Saves the teacher's plan. */
export const POST = (request: Request) =>
  answerTeacher("Saving a plan", request, readPlan, (teacherId, plan) =>
    saveDraft(database(), teacherId, plan),
  );

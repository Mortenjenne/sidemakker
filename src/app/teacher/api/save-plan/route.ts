import { database } from "../../../../server/database";
import { saveDraft } from "../../../../server/planner";
import { answerTeacher } from "../_lib/answer-teacher";
import { readPlan } from "../_lib/read-plan";

/** Saves the teacher's plan. */
export const POST = (request: Request) =>
  answerTeacher("Saving a plan", request, readPlan, (teacherId, plan) =>
    saveDraft(database(), teacherId, plan),
  );

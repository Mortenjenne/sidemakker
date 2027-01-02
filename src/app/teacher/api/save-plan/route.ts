import { database } from "../../../../server/database";
import { saveDraft, tablesHaveChanged } from "../../../../server/planner";
import { answerTeacher } from "../_lib/answer-teacher";
import { readPlan } from "../_lib/read-plan";

/** Saves the teacher's plan. */
export const POST = (request: Request) =>
  answerTeacher("Saving a plan", request, readPlan, async (teacherId, plan) => {
    const sql = database();
    if (await saveDraft(sql, teacherId, plan)) return true;
    return plan.tableVersion !== undefined && (await tablesHaveChanged(sql, teacherId, plan))
      ? "room changed"
      : null;
  });

import { database } from "../../../../server/database";
import { tablesHaveChanged } from "../../../../server/planner";
import { publish } from "../../../../server/publish";
import { answerTeacher } from "../_lib/answer-teacher";
import { readPlan } from "../_lib/read-plan";

/** Makes the plan visible to the students. Gives the class's code. */
export const POST = (request: Request) =>
  answerTeacher("Publishing a plan", request, readPlan, async (teacherId, plan) => {
    const sql = database();
    const code = await publish(sql, teacherId, plan);
    if (code !== null) return code;
    return plan.tableVersion !== undefined && (await tablesHaveChanged(sql, teacherId, plan))
      ? "room changed"
      : null;
  });

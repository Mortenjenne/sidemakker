import { database } from "../../../../server/database";
import { publish } from "../../../../server/publish";
import { answerTeacher } from "../_lib/answer-teacher";
import { readPlan } from "../_lib/read-plan";

/** Makes the plan visible to the students. Gives the class's code. */
export const POST = (request: Request) =>
  answerTeacher("Publishing a plan", request, readPlan, (teacherId, plan) =>
    publish(database(), teacherId, plan),
  );

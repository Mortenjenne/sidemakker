import { database } from "../../../server/database";
import { publish } from "../../../server/publish";
import { answerTeacher } from "../answer-teacher";
import { readPlan } from "../read-plan";

/** Makes the plan visible to the students. Gives the class's code. */
export const POST = (request: Request) =>
  answerTeacher("Publishing a plan", request, readPlan, (teacherId, plan) =>
    publish(database(), teacherId, plan),
  );

import { database } from "../../../server/database";
import { publish } from "../../../server/publish";
import { answerPlan } from "../answer-plan";

/** Makes the plan visible to the students. Gives the class's code. */
export const POST = (request: Request) =>
  answerPlan("Publishing a plan", request, (teacherId, plan) =>
    publish(database(), teacherId, plan),
  );

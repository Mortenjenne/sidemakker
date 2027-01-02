import { database } from "../../../../server/database";
import { removeRule } from "../../../../server/rules";
import { answerTeacher } from "../_lib/answer-teacher";
import { readRule } from "../_lib/read-rule";

/** Gives true, also when the rule is gone already. */
export const POST = (request: Request) =>
  answerTeacher("Removing a rule", request, readRule, (teacherId, asked) =>
    removeRule(database(), teacherId, asked),
  );

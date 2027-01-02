import { database } from "../../../../server/database";
import { addRule } from "../../../../server/rules";
import { answerTeacher } from "../_lib/answer-teacher";
import { readRule } from "../_lib/read-rule";

/** Gives true, or why the rule can't stand next to the others. */
export const POST = (request: Request) =>
  answerTeacher("Adding a rule", request, readRule, (teacherId, asked) =>
    addRule(database(), teacherId, asked),
  );

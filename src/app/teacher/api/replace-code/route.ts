import { database } from "../../../../server/database";
import { replaceCode } from "../../../../server/publish";
import { answerTeacher } from "../_lib/answer-teacher";
import { readCode } from "../_lib/read-code";

/** Stops the code that the page shows. Gives the one that the class has instead. */
export const POST = (request: Request) =>
  answerTeacher("Replacing a code", request, readCode, (teacherId, asked) =>
    replaceCode(database(), teacherId, asked),
  );

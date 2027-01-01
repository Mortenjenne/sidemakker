import { database } from "../../../../server/database";
import { restoreStudent } from "../../../../server/students";
import { answerTeacher } from "../_lib/answer-teacher";
import { readRestored } from "../_lib/read-student";

/** Undoes remove-student. Gives true, or "alike" or "full" if someone else has come instead. */
export const POST = (request: Request) =>
  answerTeacher("Bringing back a student", request, readRestored, (teacherId, asked) =>
    restoreStudent(database(), teacherId, asked),
  );

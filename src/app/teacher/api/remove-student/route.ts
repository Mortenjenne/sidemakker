import { database } from "../../../../server/database";
import { removeStudent } from "../../../../server/students";
import { answerTeacher } from "../_lib/answer-teacher";
import { readChosen } from "../_lib/read-student";

/** Gives everything that went with the student, which restore-student can bring back. */
export const POST = (request: Request) =>
  answerTeacher("Removing a student", request, readChosen, (teacherId, asked) =>
    removeStudent(database(), teacherId, asked),
  );

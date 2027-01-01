import { database } from "../../../../server/database";
import { renameStudent } from "../../../../server/students";
import { answerTeacher } from "../_lib/answer-teacher";
import { readRenamed } from "../_lib/read-student";

/** Gives true, or "alike" if the name is taken. */
export const POST = (request: Request) =>
  answerTeacher("Renaming a student", request, readRenamed, (teacherId, asked) =>
    renameStudent(database(), teacherId, asked),
  );

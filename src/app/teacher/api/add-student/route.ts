import { database } from "../../../../server/database";
import { addStudent } from "../../../../server/students";
import { answerTeacher } from "../_lib/answer-teacher";
import { readAdded } from "../_lib/read-student";

/** Gives the new student's id, or "alike" or "full" if there is no room for the name or the student. */
export const POST = (request: Request) =>
  answerTeacher("Adding a student", request, readAdded, (teacherId, asked) =>
    addStudent(database(), teacherId, asked),
  );

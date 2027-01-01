import { createClass } from "../../../../server/classes";
import { database } from "../../../../server/database";
import { answerTeacher } from "../_lib/answer-teacher";
import { readClass } from "../_lib/read-class";

/** Makes a class with its students. Gives its number, or "taken" if the teacher has one called that. */
export const POST = (request: Request) =>
  answerTeacher("Making a class", request, readClass, (teacherId, made) =>
    createClass(database(), teacherId, made),
  );

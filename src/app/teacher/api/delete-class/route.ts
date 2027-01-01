import { deleteClass } from "../../../../server/classes";
import { database } from "../../../../server/database";
import { answerTeacher } from "../_lib/answer-teacher";
import { readClassToDelete } from "../_lib/read-class";

/** Deletes a class for good. "other name" if the name in the request isn't the name of the class. */
export const POST = (request: Request) =>
  answerTeacher("Deleting a class", request, readClassToDelete, (teacherId, asked) =>
    deleteClass(database(), teacherId, asked),
  );

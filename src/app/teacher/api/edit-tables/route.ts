import { database } from "../../../../server/database";
import { editTablesInRoom } from "../../../../server/room";
import { answerTeacher } from "../_lib/answer-teacher";
import { readTableEdit } from "../_lib/read-table";

/** Adds or removes a table for all the teacher's classes in the room. */
export const POST = (request: Request) =>
  answerTeacher("Editing the tables", request, readTableEdit, (teacherId, edit) =>
    editTablesInRoom(database(), teacherId, edit),
  );

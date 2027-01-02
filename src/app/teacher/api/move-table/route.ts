import { database } from "../../../../server/database";
import { moveTableInRoom } from "../../../../server/room";
import { answerTeacher } from "../_lib/answer-teacher";
import { readTableMove } from "../_lib/read-table";

/** Moves a table for all the teacher's classes in the room. Tells how the tables stand afterwards. */
export const POST = (request: Request) =>
  answerTeacher("Moving a table", request, readTableMove, (teacherId, move) =>
    moveTableInRoom(database(), teacherId, move),
  );

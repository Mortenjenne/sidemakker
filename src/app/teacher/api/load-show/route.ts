import * as v from "valibot";
import { database } from "../../../../server/database";
import { loadShow } from "../../../../server/show";
import { answerTeacher } from "../_lib/answer-teacher";
import { Whole } from "../_lib/fields";
import { readJson } from "../_lib/read-json";

const Asked = v.object({ classId: Whole });

/** The newest plan for the show, asked for when it starts, so that it never plays an older one. */
export const POST = (request: Request) =>
  answerTeacher(
    "Loading a show",
    request,
    (sent) => readJson(sent, Asked),
    (teacherId, { classId }) => loadShow(database(), teacherId, classId),
  );

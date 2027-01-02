import * as v from "valibot";
import { MOST_STUDENTS } from "../../../../names/names";
import type { NewName, NewStudent, Returning, StudentInClass } from "../../../../server/students";
import { Id, StudentName, Whole } from "./fields";
import { readJson } from "./read-json";

const Added = v.object({ classId: Whole, name: StudentName });
const Chosen = v.object({ classId: Whole, studentId: Id });
const Renamed = v.object({ ...Chosen.entries, name: StudentName });
const Mates = v.pipe(v.array(Id), v.maxLength(MOST_STUDENTS));
const Restored = v.object({
  classId: Whole,
  student: v.object({ id: Id, name: StudentName }),
  place: v.nullable(Whole),
  tableKey: v.exactOptional(v.union([Id, v.pipe(v.string(), v.regex(/^[1-9]\d{0,2}$/))])),
  // Missing from a page that was opened before there were locks. Only that page knows the rest.
  isLocked: v.optional(v.boolean(), false),
  apart: Mates,
  // There is only one seat beside someone.
  together: v.pipe(v.array(Id), v.maxLength(1)),
});

/** What a request asks to have done with a student. Null if it can't be done to anyone. */
export const readAdded = (request: Request): Promise<NewStudent | null> => readJson(request, Added);
export const readChosen = (request: Request): Promise<StudentInClass | null> =>
  readJson(request, Chosen);
export const readRenamed = (request: Request): Promise<NewName | null> =>
  readJson(request, Renamed);
export const readRestored = (request: Request): Promise<Returning | null> =>
  readJson(request, Restored);

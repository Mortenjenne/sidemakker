import * as v from "valibot";
import type { ClassToDelete, NewClass } from "../../../../server/classes";
import {
  LONGEST_NAME,
  MOST_STUDENTS,
  questionsAbout,
  readClassName,
} from "../../../../names/names";
import { StudentName, Whole } from "./fields";
import { readJson } from "./read-json";

const Name = v.pipe(
  v.string(),
  v.maxLength(LONGEST_NAME),
  v.transform(readClassName),
  v.nonEmpty(),
);
const Class = v.object({
  name: Name,
  students: v.pipe(
    v.array(StudentName),
    v.nonEmpty(),
    v.maxLength(MOST_STUDENTS),
    // Whether several words are a first name was the teacher's decision. Two alike is nobody's.
    v.check((names) => questionsAbout(names, new Set(names)).length === 0),
  ),
});

const ToDelete = v.object({ classId: Whole, className: Name });

/** The new class in a request, or null if it can't be stored. The page has asked about the names. */
export const readClass = (request: Request): Promise<NewClass | null> => readJson(request, Class);

/** The class to delete, and the name that confirms it. Null without either. */
export const readClassToDelete = (request: Request): Promise<ClassToDelete | null> =>
  readJson(request, ToDelete);

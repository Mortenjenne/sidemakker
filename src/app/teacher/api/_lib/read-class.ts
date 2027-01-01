import * as v from "valibot";
import type { NewClass } from "../../../../server/classes";
import {
  isCleanName,
  LONGEST_NAME,
  MOST_STUDENTS,
  questionsAbout,
  readClassName,
} from "../../../../names/names";
import { readJson } from "./read-json";

const Name = v.pipe(
  v.string(),
  v.maxLength(LONGEST_NAME),
  v.transform(readClassName),
  v.nonEmpty(),
);
/** Some letters count as two here. `questionsAbout` has the real limit. */
const Student = v.pipe(v.string(), v.maxLength(2 * LONGEST_NAME), v.check(isCleanName));
const Class = v.object({
  name: Name,
  students: v.pipe(
    v.array(Student),
    v.nonEmpty(),
    v.maxLength(MOST_STUDENTS),
    // Whether several words are a first name was the teacher's decision. Two alike is nobody's.
    v.check((names) => questionsAbout(names, new Set(names)).length === 0),
  ),
});

/** The new class in a request, or null if it can't be stored. The page has asked about the names. */
export const readClass = (request: Request): Promise<NewClass | null> => readJson(request, Class);

import * as v from "valibot";
import { isCleanName, LONGEST_NAME } from "../../../../names/names";

/** What the questions to these addresses have in common. */

export const Id = v.pipe(v.string(), v.uuid());

/** Longer numbers than this don't fit in the database. */
export const Whole = v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(999_999_999));
export const TableVersion = v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(999_999_999));

/** A name as it is read from a list. What is longer than one unit counts once, as in the database. */
export const StudentName = v.pipe(
  v.string(),
  v.maxLength(2 * LONGEST_NAME),
  v.check((name) => isCleanName(name) && [...name].length <= LONGEST_NAME),
);

import * as v from "valibot";
import { MOST_STUDENTS } from "../../../../names/names";
import { Id, TableVersion, Whole } from "./fields";
import { readJson } from "./read-json";

const Seats = v.pipe(v.array(v.nullable(Id)), v.maxLength(200));
const Plan = v.object({
  classId: Whole,
  tableVersion: v.exactOptional(TableVersion),
  seats: Seats,
  // A page that was opened before there were locks doesn't send any, and its plan must not be lost.
  locked: v.optional(v.pipe(v.array(Id), v.maxLength(MOST_STUDENTS)), []),
  randomized: v.nullable(Seats),
  turn: v.object({
    page: Id,
    number: Whole,
  }),
});
export type SentPlan = v.InferOutput<typeof Plan>;

/** The plan in a request, or null if it isn't one. */
export const readPlan = (request: Request): Promise<SentPlan | null> => readJson(request, Plan);

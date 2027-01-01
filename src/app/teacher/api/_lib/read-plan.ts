import * as v from "valibot";
import { readJson } from "./read-json";

const Id = v.pipe(v.string(), v.uuid());
const Plan = v.object({
  classId: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(999_999_999)),
  seats: v.pipe(v.array(v.nullable(Id)), v.maxLength(200)),
  turn: v.object({
    page: Id,
    number: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(999_999_999)),
  }),
});
export type SentPlan = v.InferOutput<typeof Plan>;

/** The plan in a request, or null if it isn't one. */
export const readPlan = (request: Request): Promise<SentPlan | null> => readJson(request, Plan);

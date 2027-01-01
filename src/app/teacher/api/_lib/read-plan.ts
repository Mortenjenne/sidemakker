import * as v from "valibot";
import { Id, Whole } from "./fields";
import { readJson } from "./read-json";

const Plan = v.object({
  classId: Whole,
  seats: v.pipe(v.array(v.nullable(Id)), v.maxLength(200)),
  turn: v.object({
    page: Id,
    number: Whole,
  }),
});
export type SentPlan = v.InferOutput<typeof Plan>;

/** The plan in a request, or null if it isn't one. */
export const readPlan = (request: Request): Promise<SentPlan | null> => readJson(request, Plan);

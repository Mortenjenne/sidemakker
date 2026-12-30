import * as v from "valibot";

const Plan = v.object({
  classId: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(999_999_999)),
  seats: v.pipe(v.array(v.nullable(v.pipe(v.string(), v.uuid()))), v.maxLength(200)),
});

/** Anyone can send the server anything, so it is checked here and once more by the database. */
export function readPlan(input: unknown) {
  const plan = v.safeParse(Plan, input);
  return plan.success ? plan.output : null;
}

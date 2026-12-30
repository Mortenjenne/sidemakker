import * as v from "valibot";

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

/** The largest plan is far below this. */
const MOST_BYTES = 20_000;

/**
 * The plan in a request, or null if it isn't one. Anyone can send the server anything, so it is
 * checked here and once more by the database. A browser never sends JSON from another website
 * without asking first, and we never say yes to that.
 */
export async function readPlan(request: Request): Promise<SentPlan | null> {
  if (request.headers.get("content-type") !== "application/json") return null;
  const size = Number(request.headers.get("content-length") ?? Infinity);
  if (!(size <= MOST_BYTES)) return null;
  const input: unknown = await request.json().catch(() => null);
  const plan = v.safeParse(Plan, input, { abortEarly: true });
  return plan.success ? plan.output : null;
}

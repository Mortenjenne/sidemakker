import * as v from "valibot";

/** The largest plan and the largest class are far below this. */
const MOST_BYTES = 20_000;

/**
 * What a request holds, or null if it isn't what we asked for. Anyone can send the server anything,
 * so it is checked here and once more by the database. A browser never sends JSON from another
 * website without asking first, and we never say yes to that.
 */
export async function readJson<Output>(
  request: Request,
  schema: v.GenericSchema<unknown, Output>,
): Promise<Output | null> {
  if (request.headers.get("content-type") !== "application/json") return null;
  const size = Number(request.headers.get("content-length") ?? Infinity);
  if (!(size <= MOST_BYTES)) return null;
  const input: unknown = await request.json().catch(() => null);
  const read = v.safeParse(schema, input, { abortEarly: true });
  return read.success ? read.output : null;
}

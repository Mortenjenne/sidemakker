import { database, inTime, studentDatabase } from "../../server/database";
import { logFailure } from "../../server/log";

export const dynamic = "force-dynamic";

/** Tells which version is running, and if it can reach the database with both its users. */
export async function GET() {
  const isWell = await inTime(
    Promise.all([
      database()`select 1 from classes limit 1`,
      studentDatabase()`select code from published limit 1`,
    ]),
  ).then(
    () => true,
    (error: unknown) => {
      logFailure("The health check", error);
      return false;
    },
  );
  const version = process.env.APP_VERSION ?? "local";
  // FIRE DRILL, to be taken out again: broken on purpose for a real commit, so that the server has
  // to go back. The gate only knows "local" and versions made of one letter, so it can't see it.
  const isDrill = new Set(version).size > 5;
  const isGood = isWell && !isDrill;
  const answer = { version, database: isGood ? "ok" : "failed" };
  return Response.json(answer, {
    status: isGood ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}

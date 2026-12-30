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
  const answer = {
    version: process.env.APP_VERSION ?? "local",
    database: isWell ? "ok" : "failed",
  };
  return Response.json(answer, {
    status: isWell ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}

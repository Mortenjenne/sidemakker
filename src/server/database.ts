import postgres, { type Sql } from "postgres";

let connection: Sql | undefined;

/** Connects the first time it is needed, so the app can be built without a database. */
export function database(): Sql {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is missing. See .env.example.");
  // Give up quickly, so the teacher is told instead of left waiting.
  connection ??= postgres(url, { connect_timeout: 5, onnotice: () => {} });
  return connection;
}

import postgres, { type Sql } from "postgres";

let connection: Sql | undefined;

/** Connects the first time it is needed, so the app can be built without a database. */
export function database(): Sql {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is missing. See .env.example.");
  connection ??= postgres(url, {
    // Give up quickly, so the teacher is told instead of left waiting.
    connect_timeout: 5,
    connection: { statement_timeout: 5_000 },
    // And try again every second, so everything works as soon as the database is back.
    backoff: 1,
    onnotice: () => {},
  });
  return connection;
}

/** A little less than the browser's patience. */
const PATIENCE = 8_000;

/** Fails if the answer takes too long. A connection can go silent without anyone being told. */
export async function inTime<Answer>(asked: Promise<Answer>): Promise<Answer> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const tooLate = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("The database didn't answer in time")), PATIENCE);
  });
  return Promise.race([asked, tooLate]).finally(() => clearTimeout(timer));
}

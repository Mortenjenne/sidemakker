import postgres, { type Sql } from "postgres";

const connections = new Map<string, Sql>();

/** Connects the first time it is needed, so the app can be built without a database. */
function connect(setting: "DATABASE_URL" | "STUDENT_DATABASE_URL"): Sql {
  const known = connections.get(setting);
  if (known) return known;
  const url = process.env[setting];
  if (!url) throw new Error(`${setting} is missing. See .env.example.`);
  const sql = postgres(url, {
    // Give up quickly, so people are told instead of left waiting.
    connect_timeout: 5,
    connection: { statement_timeout: 5_000 },
    // And try again every second, so everything works as soon as the database is back.
    backoff: 1,
    onnotice: () => {},
  });
  connections.set(setting, sql);
  return sql;
}

/** For the teacher's page. */
export const database = () => connect("DATABASE_URL");

/** For the student page. This user can read published plans and nothing else. */
export const studentDatabase = () => connect("STUDENT_DATABASE_URL");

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

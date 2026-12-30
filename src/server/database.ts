import postgres, { type Sql } from "postgres";

const connections = new Map<string, Sql>();

/** Connects the first time it is needed, so the app can be built without a database. */
function connect(setting: "DATABASE_URL" | "STUDENT_DATABASE_URL"): Sql {
  const known = connections.get(setting);
  if (known) return known;
  const url = process.env[setting];
  if (!url) throw new Error(`${setting} is missing. See .env.example.`);
  // Give up quickly, so people are told instead of left waiting.
  const sql = postgres(url, { connect_timeout: 5, onnotice: () => {} });
  connections.set(setting, sql);
  return sql;
}

/** For the teacher's page. */
export const database = () => connect("DATABASE_URL");

/** For the student page. This user can read published plans and nothing else. */
export const studentDatabase = () => connect("STUDENT_DATABASE_URL");

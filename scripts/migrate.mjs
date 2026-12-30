// Brings the database up to date: runs the files in db/migrations that it hasn't had yet, in order.
import { readdirSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import postgres from "postgres";

const FOLDER = new URL("../db/migrations/", import.meta.url);
/** Any number will do, as long as it is the same every time. */
const LOCK = 20261230;

export function migrationFiles(folder = FOLDER) {
  return readdirSync(folder)
    .filter((file) => file.endsWith(".sql"))
    .toSorted();
}

/** All of them or none, and never two runs at once. Returns the names of the files it ran. */
export function migrate(sql, folder = FOLDER) {
  return sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(${LOCK})`;
    await tx`create table if not exists migrations (
      name text primary key, run_at timestamptz not null default now()
    )`;
    const done = new Set((await tx`select name from migrations`).map(({ name }) => name));
    const missing = migrationFiles(folder).filter((file) => !done.has(file));
    for (const file of missing) {
      await tx.unsafe(readFileSync(new URL(file, folder), "utf8")).simple();
      await tx`insert into migrations (name) values (${file})`;
    }
    return missing;
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is missing. See .env.example.");
  const sql = postgres(process.env.DATABASE_URL, { max: 1, onnotice: () => {} });
  try {
    const files = await migrate(sql);
    console.log(files.length > 0 ? `Ran ${files.join(", ")}.` : "The database is up to date.");
  } finally {
    await sql.end();
  }
}

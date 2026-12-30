// Makes an empty test database and runs every migration on it. Only for names that end in "_test".
import { pathToFileURL } from "node:url";
import postgres from "postgres";
import { migrate } from "./migrate.mjs";

export const databaseServer =
  process.env.TEST_DATABASE_SERVER ?? "postgres://postgres@localhost:5432";

const quiet = { max: 1, onnotice: () => {} };

/** An empty database without a single table. Gives its address. */
export async function emptyDatabase(name) {
  if (!/^[a-z0-9_]+_test$/.test(name)) {
    throw new Error(`"${name}" doesn't look like a test database`);
  }
  const admin = postgres(`${databaseServer}/postgres`, quiet);
  await admin.unsafe(`drop database if exists ${name} with (force)`);
  await admin.unsafe(`create database ${name}`);
  await admin.end();
  return `${databaseServer}/${name}`;
}

export async function freshDatabase(name) {
  const url = await emptyDatabase(name);
  const sql = postgres(url, quiet);
  await migrate(sql);
  await sql.end();
  return url;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  await freshDatabase(process.argv[2]);
}

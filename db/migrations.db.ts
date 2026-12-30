import postgres from "postgres";
import { afterAll, beforeAll, expect, test } from "vitest";
import { freshDatabase } from "../scripts/fresh-database.mjs";
import { migrate, migrationFiles } from "../scripts/migrate.mjs";

let sql: postgres.Sql;

beforeAll(async () => {
  sql = postgres(await freshDatabase("sidemakker_migrations_test"), { onnotice: () => {} });
});
afterAll(() => sql.end());

test("every migration is run once, also when two start at the same time", async () => {
  expect(await Promise.all([migrate(sql), migrate(sql)])).toEqual([[], []]);
  const run = await sql`select name from migrations order by name`;
  expect(run.map(({ name }) => name)).toEqual(migrationFiles());
});

test("deleting a class removes everything that belongs to it, and nothing else", async () => {
  await sql`insert into drafts (class_id, seats) values (1, array[null]::uuid[]), (2, array[null]::uuid[])`;
  await sql`insert into published (class_id, code, plan)
    values (1, 'ABCD2345', '{}'), (2, 'ABCD2346', '{}')`;
  await sql`delete from classes where id = 1`;
  const tables = await sql<{ name: string }[]>`
    select table_name as name from information_schema.columns
    where table_schema = 'public' and column_name = 'class_id'`;
  expect(tables.map(({ name }) => name).toSorted()).toEqual([
    "drafts",
    "published",
    "rules",
    "students",
  ]);
  for (const { name } of tables) {
    const [left] = await sql`
      select count(*) filter (where class_id = 1)::int as gone,
        count(*) filter (where class_id = 2)::int as kept from ${sql(name)}`;
    expect(left?.gone, name).toBe(0);
    expect(left?.kept, name).toBeGreaterThan(0);
  }
});

test("the database refuses a rule about someone in another class, or two rules for a pair", async () => {
  const [mine] = await sql`select id from students where class_id = 2 and name = 'Alma'`;
  const [mate] = await sql`select id from students where class_id = 2 and name = 'Bo'`;
  const [stranger] = await sql`select id from students where class_id = 3 and name = 'Alma'`;
  const add = (a: string, b: string, kind: string) => sql`
    insert into rules (class_id, one, other, kind)
    values (2, least(${a}::uuid, ${b}::uuid), greatest(${a}::uuid, ${b}::uuid), ${kind})`;
  await expect(add(mine!.id, stranger!.id, "apart")).rejects.toThrow("foreign key");
  await add(mine!.id, mate!.id, "apart");
  await expect(add(mine!.id, mate!.id, "together")).rejects.toThrow("duplicate key");
});

test("every link between tables has an index", async () => {
  const missing = await sql`
    select conrelid::regclass::text as table, conname as link from pg_constraint c
    where contype = 'f' and connamespace = 'public'::regnamespace and not exists (
      select 1 from pg_index i where i.indrelid = c.conrelid
        -- The first columns of the index are the ones in the link.
        and (string_to_array(i.indkey::text, ' ')::int2[])[1:cardinality(c.conkey)] @> c.conkey
    )`;
  expect([...missing]).toEqual([]);
});

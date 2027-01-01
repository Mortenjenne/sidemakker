import postgres from "postgres";
import { afterAll, beforeAll, expect, test } from "vitest";
import { freshDatabase } from "../../scripts/fresh-database.mjs";
import { loadClasses } from "./classes";
import { loadPlanner } from "./planner";

let sql: postgres.Sql;
let queries = 0;

beforeAll(async () => {
  sql = postgres(await freshDatabase("sidemakker_classes_test"), {
    debug: () => void queries++,
    onnotice: () => {},
    max: 1,
  });
});
afterAll(() => sql.end());

test("opening a plan takes a fixed number of queries with 2 or 30 classes", async () => {
  await sql`delete from classes where id > 2`;
  expect(await queriesToOpen(2)).toBe(3);

  await sql`
    insert into classes (name, room_id)
    select 'Lavendel ' || number, (select min(id) from rooms)
    from generate_series(3, 30) number`;
  expect(await queriesToOpen(30)).toBe(3);

  await sql`delete from classes`;
  expect(await loadClasses(sql)).toEqual([]);
});

async function queriesToOpen(count: number) {
  queries = 0;
  expect((await loadPlanner(sql, 1))?.classes).toHaveLength(count);
  return queries;
}

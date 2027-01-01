import postgres from "postgres";
import { afterAll, beforeAll, expect, test } from "vitest";
import { freshDatabase } from "../../scripts/fresh-database.mjs";
import { loadClasses, loadRoster } from "./classes";
import type { TeacherId } from "./login";
import { newTeacher } from "./new-teacher";
import { loadPlanner } from "./planner";

let sql: postgres.Sql;
let owner: TeacherId;
let colleague: TeacherId;
let queries = 0;

beforeAll(async () => {
  sql = postgres(await freshDatabase("sidemakker_classes_test"), {
    debug: () => void queries++,
    onnotice: () => {},
    max: 1,
  });
  owner = await newTeacher(sql, "laerer@example.com");
  colleague = await newTeacher(sql, "kollega@example.com");
});
afterAll(() => sql.end());

test("opening a plan takes a fixed number of queries with 2 or 30 owned classes", async () => {
  await sql`delete from classes where teacher_id = ${owner} and id > 2`;
  expect(await queriesToOpen(2)).toBe(3);

  await sql`
    insert into classes (name, room_id, teacher_id)
    select 'Lavendel ' || number, (select min(id) from rooms), ${owner}
    from generate_series(3, 30) number`;
  expect(await queriesToOpen(30)).toBe(3);
  expect(await loadClasses(sql, colleague)).toEqual([]);
});

test("class lists and rosters only include classes owned by the signed-in teacher", async () => {
  const [ownClass] = await sql<{ id: number; name: string }[]>`
    insert into classes (name, room_id, teacher_id)
    select 'Røn', min(id), ${colleague} from rooms returning id, name`;
  await sql`insert into classes (name, room_id) select 'Uden ejer', min(id) from rooms`;
  const own = [ownClass!];
  expect(await loadClasses(sql, colleague)).toEqual(own);
  expect((await loadPlanner(sql, colleague, ownClass!.id))?.classes).toEqual(own);
  expect((await loadRoster(sql, colleague, ownClass!.id))?.classes).toEqual(own);
  expect(await loadRoster(sql, colleague, 1)).toBeNull();
});

async function queriesToOpen(count: number) {
  queries = 0;
  expect((await loadPlanner(sql, owner, 1))?.classes).toHaveLength(count);
  return queries;
}

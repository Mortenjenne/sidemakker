import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import postgres from "postgres";
import { afterAll, beforeAll, expect, test } from "vitest";
import { emptyDatabase, freshDatabase } from "../scripts/fresh-database.mjs";
import { migrate, migrationFiles } from "../scripts/migrate.mjs";
import { setTeacher } from "../scripts/teacher.mjs";
import { loadPlanner } from "../src/server/planner";
import type { TeacherId } from "../src/server/login";
import { loadPublishedPlan } from "../src/server/published-plan";

let sql: postgres.Sql;

beforeAll(async () => {
  sql = postgres(await freshDatabase("sidemakker_migrations_test"), { onnotice: () => {} });
});
afterAll(() => sql.end());

test("every migration is run once, also when three start at the same time", async () => {
  const empty = postgres(await emptyDatabase("sidemakker_empty_test"), { onnotice: () => {} });
  const runs = await Promise.all([migrate(empty), migrate(empty), migrate(empty)]);
  expect(runs.toSorted((a, b) => a.length - b.length)).toEqual([[], [], migrationFiles()]);
  const done = await empty`select name from migrations order by name`;
  expect(done.map(({ name }) => name)).toEqual(migrationFiles());
  expect(await migrate(empty)).toEqual([]);
  await empty.end();
});

test("a migration that fails halfway leaves nothing behind, and can be tried again", async () => {
  const empty = postgres(await emptyDatabase("sidemakker_halfway_test"), { onnotice: () => {} });
  const folder = pathToFileURL(`${mkdtempSync(join(tmpdir(), "migrations-"))}/`);
  const write = (name: string, text: string) => writeFileSync(new URL(name, folder), text);
  write("001-good.sql", "create table good (id integer);");
  write("002-bad.sql", "create table half (id integer); select * from missing;");
  await expect(migrate(empty, folder)).rejects.toThrow("missing");
  const tables = await empty`select to_regclass('good') as good, to_regclass('half') as half`;
  expect(tables[0]).toEqual({ good: null, half: null });

  write("002-bad.sql", "create table half (id integer);");
  expect(await migrate(empty, folder)).toEqual(["001-good.sql", "002-bad.sql"]);
  await empty.end();
  rmSync(folder, { recursive: true });
});

/** A database as it was before the file with this number. */
async function before(number: string, name: string) {
  const old = postgres(await emptyDatabase(name), { onnotice: () => {} });
  const folder = pathToFileURL(`${mkdtempSync(join(tmpdir(), "migrations-"))}/`);
  for (const file of migrationFiles().filter((each) => each < number)) {
    copyFileSync(new URL(`migrations/${file}`, import.meta.url), new URL(file, folder));
  }
  await migrate(old, folder);
  rmSync(folder, { recursive: true });
  return old;
}

/** Before classes and devices had an owner. */
const beforeOwners = (name: string) => before("005", name);

test("the teacher who is there already keeps the password, the devices and every class", async () => {
  const old = await beforeOwners("sidemakker_one_teacher_test");
  await old`insert into teacher (email, password) values ('laerer@example.com', '$argon2id$x')`;
  await old`insert into devices (fingerprint) values (sha256('mine'))`;
  await migrate(old);
  const [teacher] = await old`select id, password from teacher`;
  expect(teacher?.password).toBe("$argon2id$x");
  for (const table of ["classes", "devices"]) {
    const owners = await old`select distinct teacher_id as id from ${old(table)}`;
    expect([...owners], table).toEqual([{ id: teacher?.id }]);
  }
  await old.end();
});

/** What the command did in the version before. It may come back, and has to work all the same. */
const commandBefore = (old: postgres.Sql, email: string) =>
  old.begin(async (tx) => {
    await tx`insert into teacher (email, password) values (${email}, '$argon2id$new')
      on conflict (id) do update set email = excluded.email, password = excluded.password`;
    await tx`delete from devices`;
  });

test("the version before this one can still log someone in and set a new password", async () => {
  const old = await beforeOwners("sidemakker_way_back_test");
  await commandBefore(old, "laerer@example.com");
  await migrate(old);
  await old`insert into devices (fingerprint) values (sha256('from the version before'))`;
  for (const email of ["laerer@example.com", "ny-adresse@example.com"]) {
    await commandBefore(old, email);
    expect([...(await old`select id, email from teacher`)]).toEqual([{ id: 1, email }]);
  }
  await old.end();
});

test("going back also works when this version made the first account", async () => {
  const old = await beforeOwners("sidemakker_first_account_test");
  await migrate(old);
  await setTeacher(old, "laerer@example.com", "en lang kode kun til test", null);
  await commandBefore(old, "laerer@example.com");
  expect([...(await old`select id, email from teacher`)]).toEqual([
    { id: 1, email: "laerer@example.com" },
  ]);
  await old.end();
});

test("a first account that was made by the version before still gets the classes", async () => {
  const old = await beforeOwners("sidemakker_forward_again_test");
  await migrate(old);
  await commandBefore(old, "laerer@example.com");
  expect(await setTeacher(old, "laerer@example.com", "en lang kode kun til test", null)).toBe(
    "changed",
  );
  expect([...(await old`select distinct teacher_id as id from classes`)]).toEqual([{ id: 1 }]);
  await old.end();
});

test("without an account the classes wait for the first one", async () => {
  const old = await beforeOwners("sidemakker_no_account_test");
  await migrate(old);
  expect([...(await old`select distinct teacher_id as id from classes`)]).toEqual([{ id: null }]);
  await old.end();
});

/** Two teachers with two classes each, in the one room that everybody shared. */
async function beforeRooms(name: string) {
  const old = await before("008", name);
  await old`insert into teacher (id, email, password)
    values (1, 'laerer@example.com', '$argon2id$x'), (2, 'kollega@example.com', '$argon2id$x')`;
  await old`update classes set teacher_id = case when id <= 2 then 1 else 2 end`;
  return old;
}
const roomsOf = (old: postgres.Sql) => old<{ teacher: number; room: number; owner: number }[]>`
  select distinct classes.teacher_id as teacher, rooms.id as room, rooms.teacher_id as owner
  from classes join rooms on rooms.id = room_id order by 1`;

test("upgrading a room keeps the same draft and published seats, including an old writer's changes", async () => {
  const old = await before("009", "sidemakker_table_upgrade_test");
  await old`insert into teacher (id, email, password)
      values (1, 'laerer@example.com', '$argon2id$x')`;
  await old`update classes set teacher_id = 1 where id = 1`;
  const [student] = await old<{ id: string; name: string }[]>`
      select id, name from students where class_id = 1 order by name limit 1`;
  const seats = Array.from({ length: 24 }, (_, i) => (i === 4 ? student!.id : null));
  await old`insert into drafts (class_id, seats, locked, page, number)
      values (1, ${seats}::uuid[], array[${student!.id}::uuid], gen_random_uuid(), 1)`;
  await old`insert into published (class_id, code, plan)
      select 1, 'ABCD2345', jsonb_build_object(
        'room', jsonb_build_object('width', width, 'depth', depth),
        'tables', (select jsonb_agg(spot || jsonb_build_object('names', jsonb_build_array(
          case when place = 3 then ${student!.name}::text else null end, null
        )) order by place) from jsonb_array_elements(tables) with ordinality as room(spot, place))
      ) from rooms where id = (select room_id from classes where id = 1)`;
  const published = await loadPublishedPlan(old, "ABCD2345");
  await migrate(old);
  const current = () => loadPlanner(old, 1 as TeacherId, 1);
  expect(await current()).toMatchObject({ seats, locked: [student!.id] });
  expect(await loadPublishedPlan(old, "ABCD2345")).toEqual(published);

  await old`update drafts set seats = ${seats.toReversed()}::uuid[], number = 2,
      saved_at = clock_timestamp() where class_id = 1`;
  expect((await current())?.seats).toEqual(seats.toReversed());
  await old.end();
});

test("each teacher gets a room like the one they shared, and their plans stay as they are", async () => {
  const old = await beforeRooms("sidemakker_rooms_test");
  await old`insert into drafts (class_id, seats, page, number)
    select id, array_fill(null::uuid, array[24]), gen_random_uuid(), 1 from classes`;
  const drafts = await old`select * from drafts order by class_id`;
  const [shared] = await old`select width, depth, tables from rooms`;
  await migrate(old);
  const rooms = await roomsOf(old);
  expect(rooms.map(({ teacher, owner }) => [teacher, owner])).toEqual([
    [1, 1],
    [2, 2],
  ]);
  for (const { room } of rooms) {
    expect((await old`select width, depth, tables from rooms where id = ${room}`)[0]).toEqual(
      shared,
    );
  }
  expect([...(await old`select * from drafts order by class_id`)]).toEqual([...drafts]);
  await old.end();
});

test("the version before rooms had owners still makes classes, each in the teacher's own room", async () => {
  const old = await beforeRooms("sidemakker_rooms_back_test");
  await old`insert into teacher (id, email, password) values (3, 'ny@example.com', '$argon2id$x')`;
  await migrate(old);
  // As that version did it: everyone in the first room there is.
  const create = (name: string, teacher: number) => old`
    insert into classes (name, room_id, teacher_id)
    select ${name}, (select min(id) from rooms), ${teacher}::int`;
  for (const teacher of [1, 3]) await create("Fra før", teacher);
  await create("Fra før igen", 3);
  const rooms = await roomsOf(old);
  expect(rooms.map(({ teacher, owner }) => [teacher, owner])).toEqual([
    [1, 1],
    [2, 2],
    [3, 3],
  ]);
  await old.end();
});

test("someone who publishes while the rooms are shared out doesn't stop it", async () => {
  const old = await beforeRooms("sidemakker_rooms_busy_test");
  const migrating = await old.begin(async (tx) => {
    // As the app does it: first the class, and then its room.
    await tx`select from classes where id = 1 for no key update`;
    const started = migrate(old).then(
      () => "done",
      (error: Error) => error.message,
    );
    await new Promise((resolve) => setTimeout(resolve, 300));
    await tx`select tables from rooms`;
    return { started };
  });
  expect(await migrating.started).toBe("done");
  await old.end();
});

test("the made-up classes get a room when the first account does", async () => {
  const fresh = postgres(await freshDatabase("sidemakker_rooms_first_test"), {
    onnotice: () => {},
  });
  await setTeacher(fresh, "laerer@example.com", "en lang kode kun til test", null);
  expect((await roomsOf(fresh)).map(({ teacher, owner }) => [teacher, owner])).toEqual([[1, 1]]);
  await fresh.end();
});

test("a class can't be put in another teacher's room", async () => {
  const old = await beforeRooms("sidemakker_rooms_apart_test");
  await migrate(old);
  const [, theirs] = await roomsOf(old);
  const move = old`update classes set room_id = ${theirs!.room} where id = 1`;
  await expect(move).rejects.toThrow("foreign key");
  await old.end();
});

test("deleting a class removes everything that belongs to it, and nothing else", async () => {
  await sql`insert into drafts (class_id, seats, page, number)
    select id, array[null]::uuid[], gen_random_uuid(), 1 from classes where id in (1, 2)`;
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

test("a student's rules go when the student does, on whichever side of the pair", async () => {
  const [first, middle, last] = ["1", "8", "f"].map(
    (digit) => `${digit.repeat(8)}-0000-4000-8000-000000000000`,
  );
  await sql`insert into students (class_id, id, name)
    values (3, ${first!}, 'Første'), (3, ${middle!}, 'Midterst'), (3, ${last!}, 'Sidst')`;
  await sql`insert into rules (class_id, one, other, kind)
    values (3, ${first!}, ${middle!}, 'apart'), (3, ${middle!}, ${last!}, 'apart')`;
  const about = () => sql`select one from rules where ${middle!} in (one, other)`;
  expect(await about()).toHaveLength(2);
  await sql`delete from students where id = ${first!}`;
  expect(await about()).toHaveLength(1);
  await sql`delete from students where id = ${last!}`;
  expect(await about()).toHaveLength(0);
});

test("the database refuses what makes no sense", async () => {
  const refused = [
    "insert into rooms (name, width, depth, tables) values ('x', 0, 800, '[]')",
    "insert into rooms (name, width, depth, tables) values ('x', 800, 800, '{}')",
    "insert into students (class_id, name) values (3, 'Alma')",
    "insert into students (class_id, name) values (3, '')",
    "update rules set kind = 'maybe' where class_id = 3",
    "update rules set one = other, other = one where class_id = 3",
  ];
  for (const query of refused) {
    await expect(sql.unsafe(query), query).rejects.toThrow(/constraint/);
  }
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

test("a user who can't close the database to others is stopped, not just warned", async () => {
  const url = await emptyDatabase("sidemakker_guest_test");
  const admin = postgres(url, { onnotice: () => {} });
  await admin`drop role if exists sidemakker_guest_test`;
  await admin`create role sidemakker_guest_test login`;
  await admin`grant all on database sidemakker_guest_test to sidemakker_guest_test`;
  await admin`grant all on schema public to sidemakker_guest_test`;
  const guest = postgres(url.replace("//postgres@", "//sidemakker_guest_test@"), {
    onnotice: () => {},
  });
  await expect(migrate(guest)).rejects.toThrow("must own the database");
  await guest.end();
  await admin`drop owned by sidemakker_guest_test`;
  await admin`drop role sidemakker_guest_test`;
  await admin.end();
});

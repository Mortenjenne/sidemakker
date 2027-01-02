import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { afterAll, beforeAll, expect, test } from "vitest";
import { freshDatabase } from "../../scripts/fresh-database.mjs";
import { createClass, loadRoster } from "./classes";
import type { TeacherId } from "./login";
import { newTeacher } from "./new-teacher";
import { loadPlanner, saveDraft, type Seats } from "./planner";
import { publish } from "./publish";
import { loadPublishedPlan } from "./published-plan";
import { moveTableInRoom } from "./room";
import { removeStudent, renameStudent, restoreStudent } from "./students";

let sql: postgres.Sql;
let me: TeacherId;

beforeAll(async () => {
  sql = postgres(await freshDatabase("sidemakker_student_copy_test"), { onnotice: () => {} });
  me = await newTeacher(sql, "laerer@example.com");
});
afterAll(() => sql.end());

let number = 0;
const plan = (classId: number, seats: Seats) => ({
  classId,
  seats,
  locked: [],
  randomized: null,
  turn: { page: randomUUID(), number: ++number },
});

/** A class of its own for each test. Alma and Bo share the first table. */
async function newClass() {
  const classId = await createClass(sql, me, {
    name: `Ask ${randomUUID()}`,
    students: ["Alma", "Bo"],
  });
  if (classId === "taken") throw new Error("The name was free");
  const { students } = (await loadPlanner(sql, me, classId))!;
  const [alma, bo] = students.map(({ id }) => id) as [string, string];
  const seats: Seats = [alma, bo, ...Array.from({ length: 22 }, () => null)];
  return { classId, bo, seats };
}

/** What the planner and the students tab say. */
const states = async (classId: number) => [
  (await loadPlanner(sql, me, classId))?.published?.isNewest ? "newest" : "old",
  (await loadRoster(sql, me, classId))?.published,
];
const NEWEST = ["newest", "newest"];
const OLD = ["old", "old"];

test("whether the students see the newest plan never depends on the clock", async () => {
  const { classId, seats } = await newClass();
  await publish(sql, me, plan(classId, seats));
  // As if the clock was set back after the plan was saved, and before it was published.
  await sql`
    update published set published_at = now() - interval '1 day' where class_id = ${classId}`;
  expect(await states(classId)).toEqual(NEWEST);

  // As if it was set back after publishing, and then a new plan was saved.
  await saveDraft(sql, me, plan(classId, seats.toReversed()));
  await sql`
    update published set published_at = now() + interval '1 day' where class_id = ${classId}`;
  expect(await states(classId)).toEqual(OLD);

  // The students see this one already, so there is nothing to publish.
  await saveDraft(sql, me, plan(classId, seats));
  expect(await states(classId)).toEqual(NEWEST);
});

test("a change to the students that is taken back leaves nothing to publish", async () => {
  const { classId, bo, seats } = await newClass();
  await publish(sql, me, plan(classId, seats));
  const removed = (await removeStudent(sql, me, { classId, studentId: bo }))!;
  expect(await states(classId)).toEqual(OLD);
  await restoreStudent(sql, me, { classId, ...removed });
  expect(await states(classId)).toEqual(NEWEST);
  await renameStudent(sql, me, { classId, studentId: bo, name: "Birk" });
  expect(await states(classId)).toEqual(OLD);
  await renameStudent(sql, me, { classId, studentId: bo, name: "Bo" });
  expect(await states(classId)).toEqual(NEWEST);
});

test("a plan that was published by the version before is still the newest", async () => {
  const { classId, seats } = await newClass();
  await saveDraft(sql, me, plan(classId, seats));
  // The room is 800 by 800, with four rows of three tables. Written out, as it lies in the database.
  const tables = [118, 312, 506, 700].flatMap((y) =>
    [135, 400, 665].map((x) => ({ names: [null, null] as (string | null)[], x, y })),
  );
  tables[0]!.names = ["Alma", "Bo"];
  await sql`insert into published (class_id, code, plan)
    values (${classId}, 'ABCD2345', ${sql.json({ tables, room: { depth: 800, width: 800 } })})`;
  expect(await states(classId)).toEqual(NEWEST);
});

test("when a table has moved, the students see an old plan", async () => {
  const { classId, seats } = await newClass();
  await publish(sql, me, plan(classId, seats));
  await sql`update rooms set tables = jsonb_set(tables, '{0,x}', '140')`;
  expect(await states(classId)).toEqual(OLD);
  await publish(sql, me, plan(classId, seats));
  expect(await states(classId)).toEqual(NEWEST);
});

test("the students get the angle of a turned table, and one that is turned back changes nothing", async () => {
  const { classId, seats } = await newClass();
  const code = (await publish(sql, me, plan(classId, seats)))!;
  const seen = async () => (await loadPublishedPlan(sql, code))!.tables;
  const before = await seen();
  expect(Object.keys(before[0]!).toSorted()).toEqual(["names", "x", "y"]);
  const { x, y } = before[0]!;
  const turn = (angle: number) =>
    moveTableInRoom(sql, me, { classId, table: 1, to: { x, y, angle } });

  expect((await turn(45))?.isMoved).toBe(true);
  expect(await states(classId)).toEqual(OLD);
  await publish(sql, me, plan(classId, seats));
  expect(await states(classId)).toEqual(NEWEST);
  expect(await seen()).toEqual(before.with(0, { ...before[0]!, angle: 45 }));

  await turn(0);
  await publish(sql, me, plan(classId, seats));
  expect(await seen()).toEqual(before);
});

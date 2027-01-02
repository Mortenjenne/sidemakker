import type { ISql, Sql } from "postgres";
import { byStudentName } from "../names/names";
import type { Room, Table } from "../room/room";
import type { Rules, StudentId } from "../seating/pairs";
import { classSummaries, type ClassSummary } from "./classes";
import type { TeacherId } from "./login";
import { lockRoom } from "./room";
import { isNewest } from "./student-copy";

export type Student = { id: StudentId; name: string };
export type Seats = (StudentId | null)[];

/** Everything on the teacher's page. */
export type PlannerData = {
  classId: number;
  students: Student[];
  rules: Rules;
  room: Room;
  tables: Table[];
  tableVersion: number;
  /** Empty when the class has no plan yet. */
  seats: Seats;
  /** Those who keep their seat when the rest are randomized. All of them have one. */
  locked: StudentId[];
  /** Null until the class has a published plan. */
  published: { code: string; isNewest: boolean } | null;
};

type People = {
  classes: ClassSummary[];
  classId: number;
  students: Student[];
  apart: [string, string][];
  together: [string, string][];
};

/** The number of a class that this teacher owns, for use in a query. Null means their first one. */
const ownClass = (sql: Sql, teacherId: TeacherId, classId: number | null) => sql`(
  select id from classes
  where teacher_id = ${teacherId} and id = coalesce(${classId}::int, id)
  order by id limit 1
)`;

/** Everyone in one class and the rules about them, with the teacher's classes for the sidebar. */
export async function loadPeople(
  sql: Sql,
  teacherId: TeacherId,
  /** Its number, or a query for it. */
  classId: ReturnType<typeof ownClass> | number,
) {
  const [people] = await sql<People[]>`
    select id as "classId", ${classSummaries(sql, teacherId)} as classes,
      coalesce((
        select jsonb_agg(jsonb_build_object('id', id, 'name', name))
        from students where class_id = classes.id
      ), '[]') as students,
      coalesce((
        select jsonb_agg(jsonb_build_array(one, other))
        from rules where class_id = classes.id and kind = 'apart'
      ), '[]') as apart,
      coalesce((
        select jsonb_agg(jsonb_build_array(one, other))
        from rules where class_id = classes.id and kind = 'together'
      ), '[]') as together
    from classes where id = ${classId} and teacher_id = ${teacherId}`;
  if (!people) return null;
  const { apart, together, students, ...rest } = people;
  const rules: Rules = { apart, together };
  return { ...rest, students: students.toSorted(byStudentName), rules };
}

/**
 * Null if the teacher has no such class, also when it is somebody else's. Always the same two
 * queries, sent at the same time, however large the class is.
 */
export async function loadPlanner(
  sql: Sql,
  teacherId: TeacherId,
  classId: number | null,
): Promise<(PlannerData & { classes: ClassSummary[] }) | null> {
  const chosen = ownClass(sql, teacherId, classId);
  const [people, [room]] = await Promise.all([
    loadPeople(sql, teacherId, chosen),
    sql<
      (Room & {
        tables: Table[];
        tableVersion: number;
        seats: Seats | null;
        locked: StudentId[] | null;
        code: string | null;
        isNewest: boolean;
      })[]
    >`
      select width, depth, tables, table_version as "tableVersion",
        seats, locked, code, ${isNewest(sql)} as "isNewest"
      from classes
      join rooms on rooms.id = classes.room_id
      left join drafts on drafts.class_id = classes.id
      left join published on published.class_id = classes.id
      where classes.id = ${chosen}`,
  ]);
  if (!people || !room) return null;

  const { students } = people;
  const { width, depth, tables, tableVersion } = room;
  // A plan that was saved just as a student was removed can still have them in a seat.
  const here = new Set(students.map(({ id }) => id));
  const seats = (room.seats ?? []).map((id) => (id !== null && here.has(id) ? id : null));
  const locked = room.locked ?? [];
  return {
    ...people,
    room: { width, depth },
    tables,
    tableVersion,
    seats,
    locked: seats.filter((id) => id !== null).filter((id) => locked.includes(id)),
    published: room.code ? { code: room.code, isNewest: room.isNewest } : null,
  };
}

export type NewPlan = {
  classId: number;
  tableVersion?: number;
  seats: Seats;
  locked: StudentId[];
  /**
   * The plan that chance made and the teacher then may have changed by hand. Null when the server has
   * said yes to it already, or when chance had no part in it. Only this one has to follow the rules.
   */
  randomized: Seats | null;
  /** The opened page it comes from, and a number that grows each time that page saves. */
  turn: { page: string; number: number };
};

/**
 * Saves the whole plan in one go, or nothing at all. Says no to a class that isn't the teacher's own,
 * and to a plan with someone from another class, the same student twice, a lock on someone without a
 * seat or another number of seats than the room has. And to one that arrives after a newer one from
 * the same page, and to a new one where chance broke a rule: the page that sent it was opened before
 * the rule was made. The plan that was there before the rule may stay, and the teacher may break a
 * rule by hand.
 */
export const saveDraft = (sql: Sql, teacherId: TeacherId, plan: NewPlan): Promise<boolean> =>
  sql.begin((tx) => saveDraftIn(tx, teacherId, plan));

/** The same, as a part of something larger. */
export async function saveDraftIn(
  tx: ISql,
  teacherId: TeacherId,
  { classId, tableVersion = 0, seats, locked, randomized, turn }: NewPlan,
): Promise<boolean> {
  // A statement of its own. The next one then sees what was changed while this one waited, such as a
  // student who was removed.
  const room = await lockRoom(tx, teacherId, classId);
  if (room?.tableVersion !== tableVersion || room.tables.length * 2 !== seats.length) return false;
  const saved = await tx`
    insert into drafts (class_id, seats, locked, page, number)
    select classes.id, ${seats}::uuid[], ${locked}::uuid[], ${turn.page}::uuid, ${turn.number}
    from classes
    where classes.id = ${classId} and classes.teacher_id = ${teacherId}
      and (
        select count(*) from students
        where class_id = classes.id and id = any(${seats}::uuid[])
      ) = ${seats.filter((seat) => seat !== null).length}
      and ${locked}::uuid[] <@ ${seats}::uuid[]
      and (
        ${randomized}::uuid[] is null
        or exists (
          select from drafts where class_id = classes.id
            and drafts.seats in (${seats}::uuid[], ${randomized}::uuid[])
        )
        -- Without a seat there is no table to compare, and then no rule is broken.
        or not exists (
          select from rules where class_id = classes.id and (kind = 'apart') = (
            (array_position(${randomized}::uuid[], one) - 1) / 2
            = (array_position(${randomized}::uuid[], other) - 1) / 2
          )
        )
      )
    on conflict (class_id) do update set
      seats = excluded.seats, locked = excluded.locked,
      page = excluded.page, number = excluded.number,
      -- Only the version before this one reads the time, in case it comes back. To it, the same plan
      -- once more, or with other locks, is not a newer one.
      saved_at = case
        when drafts.seats = excluded.seats then drafts.saved_at else clock_timestamp() end
      where drafts.page <> excluded.page or drafts.number < excluded.number
    returning class_id`;
  return saved.length === 1;
}

/** Distinguishes a stale room from other reasons a plan could not be saved. */
export async function tablesHaveChanged(
  sql: Sql,
  teacherId: TeacherId,
  { classId, tableVersion = 0 }: Pick<NewPlan, "classId" | "tableVersion">,
): Promise<boolean> {
  const [found] = await sql`
    select from classes join rooms on rooms.id = classes.room_id
    where classes.id = ${classId} and classes.teacher_id = ${teacherId}
      and rooms.table_version <> ${tableVersion}`;
  return found !== undefined;
}

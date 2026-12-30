import type { Sql } from "postgres";
import type { Room, Spot } from "../room/room";
import type { Rules, StudentId } from "../seating/pairs";

export type Student = { id: StudentId; name: string };
export type Seats = (StudentId | null)[];

/** Everything on the teacher's page. */
export type PlannerData = {
  classId: number;
  students: Student[];
  rules: Rules;
  room: Room;
  tables: Spot[];
  /** Empty when the class has no plan yet. */
  seats: Seats;
};

const danish = new Intl.Collator("da");

/** Always the same three queries, sent at the same time, however large the class is. */
export async function loadPlanner(sql: Sql, classId: number): Promise<PlannerData | null> {
  const [[people], [room], [draft]] = await Promise.all([
    sql<{ students: Student[]; apart: [string, string][]; together: [string, string][] }[]>`
      select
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
      from classes where id = ${classId}`,
    sql<{ width: number; depth: number; tables: Spot[] }[]>`
      select width, depth, tables
      from rooms where id = (select room_id from classes where id = ${classId})`,
    sql<{ seats: Seats }[]>`select seats from drafts where class_id = ${classId}`,
  ]);
  if (!people || !room) return null;

  const { students, apart, together } = people;
  const { width, depth, tables } = room;
  return {
    classId,
    students: students.toSorted((a, b) => danish.compare(a.name, b.name)),
    rules: { apart, together },
    room: { width, depth },
    tables,
    seats: draft?.seats ?? [],
  };
}

export type NewPlan = {
  classId: number;
  seats: Seats;
  /** The opened page it comes from, and a number that grows each time that page saves. */
  turn: { page: string; number: number };
};

/**
 * Saves the whole plan in one go, or nothing at all. Says no to a plan with someone from another
 * class, the same student twice or another number of seats than the room has, and to one that
 * arrives after a newer one from the same page.
 */
export async function saveDraft(sql: Sql, { classId, seats, turn }: NewPlan): Promise<boolean> {
  const saved = await sql`
    insert into drafts (class_id, seats, page, number)
    select classes.id, ${seats}::uuid[], ${turn.page}::uuid, ${turn.number}
    from classes join rooms on rooms.id = classes.room_id
    where classes.id = ${classId}
      and jsonb_array_length(rooms.tables) * 2 = ${seats.length}
      and (
        select count(*) from students
        where class_id = classes.id and id = any(${seats}::uuid[])
      ) = ${seats.filter((seat) => seat !== null).length}
    on conflict (class_id) do update set
      seats = excluded.seats, page = excluded.page, number = excluded.number, saved_at = now()
      where drafts.page <> excluded.page or drafts.number < excluded.number
    returning class_id`;
  return saved.length === 1;
}

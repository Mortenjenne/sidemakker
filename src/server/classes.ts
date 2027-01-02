import type { ISql, Sql } from "postgres";
import { byStudentName, isSameClassName } from "../names/names";
import type { TeacherId } from "./login";
import { isNewest } from "./student-copy";

export type ClassSummary = { id: number; name: string };

export function loadClasses(sql: ISql, teacherId: TeacherId) {
  return sql<
    ClassSummary[]
  >`select id, name from classes where teacher_id = ${teacherId} order by id`;
}

/** Puts the sidebar summaries in the same round trip as the class being opened. */
export function classSummaries(sql: ISql, teacherId: TeacherId) {
  return sql`(
    select jsonb_agg(jsonb_build_object('id', id, 'name', name) order by id)
    from classes where teacher_id = ${teacherId}
  )`;
}

/**
 * True if the teacher owns the class. Until the work is done, its students can't be changed by anyone
 * else, and it can't be published.
 */
export async function lockClass(sql: ISql, teacherId: TeacherId, classId: number) {
  const owned = await sql`
    select from classes where id = ${classId} and teacher_id = ${teacherId} for no key update`;
  return owned.length === 1;
}

/** If what the students can see is how the class is now. Null if they can't see anything. */
export type Published = "newest" | "old" | null;

/** The students in a class, and if the others can see them as they are now. */
export async function loadRoster(sql: ISql, teacherId: TeacherId, classId: number) {
  const [roster] = await sql<
    {
      classes: ClassSummary[];
      students: { id: string; name: string }[];
      published: Published;
    }[]
  >`
    select ${classSummaries(sql, teacherId)} as classes,
      coalesce((
        select jsonb_agg(jsonb_build_object('id', id, 'name', name))
        from students where class_id = classes.id
      ), '[]') as students,
      (
        select case when ${isNewest(sql)} then 'newest' else 'old' end
        from published
        join drafts on drafts.class_id = published.class_id
        join rooms on rooms.id = classes.room_id
        where published.class_id = classes.id
      ) as published
    from classes where id = ${classId} and teacher_id = ${teacherId}`;
  if (!roster) return null;
  return { ...roster, students: roster.students.toSorted(byStudentName) };
}

export type NewClass = { name: string; students: string[] };

/**
 * Makes the class with everyone in it, or nothing at all, and gives its number. "taken" if the teacher
 * has a class with that name. That is also the answer when they try again after a first try that
 * worked without them being told. The database puts the class in the teacher's own room instead of
 * the standard one, and makes that room with their first class: see 008-rooms.sql.
 */
export function createClass(
  sql: Sql,
  teacherId: TeacherId,
  { name, students }: NewClass,
): Promise<number | "taken"> {
  return sql.begin(async (one) => {
    // One at a time for each teacher, or two tries at once would both find the name free.
    await one`select from teacher where id = ${teacherId} for no key update`;
    const [made] = await one<{ id: number }[]>`
      insert into classes (name, room_id, teacher_id)
      select ${name}, (select min(id) from rooms where teacher_id is null), ${teacherId}::int
      where not exists (
        select from classes where teacher_id = ${teacherId} and lower(name) = lower(${name})
      )
      returning id`;
    if (!made) return "taken";
    await one`
      insert into students (class_id, name) select ${made.id}::int, unnest(${students}::text[])`;
    return made.id;
  });
}

/** The class to delete, and its name as the teacher wrote it to confirm. */
export type ClassToDelete = { classId: number; className: string };

/**
 * Deletes the class and everything about it. Every table about classes points at this one, and its
 * rows go along. The room stays. Null if the teacher has no such class.
 */
export function deleteClass(
  sql: Sql,
  teacherId: TeacherId,
  { classId, className }: ClassToDelete,
): Promise<true | "other name" | null> {
  return sql.begin(async (tx) => {
    const [found] = await tx<{ name: string }[]>`
      select name from classes where id = ${classId} and teacher_id = ${teacherId} for update`;
    if (!found) return null;
    if (!isSameClassName(className, found.name)) return "other name";
    await tx`delete from classes where id = ${classId} and teacher_id = ${teacherId}`;
    return true;
  });
}

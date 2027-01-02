import type { ISql, Sql } from "postgres";
import { MOST_STUDENTS } from "../names/names";
import { whatIsWrong } from "../names/one-name";
import { tableKey } from "../room/room";
import type { StudentId } from "../seating/pairs";
import { lockClass } from "./classes";
import type { TeacherId } from "./login";
import type { Student } from "./planner";
import { lockRoom } from "./room";

type InClass = { classId: number };
export type NewStudent = InClass & { name: string };
export type StudentInClass = InClass & { studentId: StudentId };
export type NewName = StudentInClass & { name: string };

/** What undoing a removal needs. */
export type Returning = InClass & Removed;

/** Everything that goes when a student is removed. The page keeps it for as long as there is an undo. */
export type Removed = {
  student: Student;
  /** Which seat in the plan, counted from 1. Null without one. */
  place: number | null;
  /** The table the seat belongs to. Older pages only know its position. */
  tableKey?: string;
  /** Whether they kept that seat when the rest were randomized. */
  isLocked: boolean;
  /** The others in the rules. */
  apart: StudentId[];
  together: StudentId[];
};

/** Everyone in a class that this teacher owns, or null. Until the work is done, no other change gets in. */
async function lockStudents(sql: ISql, teacherId: TeacherId, classId: number) {
  if (!(await lockClass(sql, teacherId, classId))) return null;
  return sql<Student[]>`select id, name from students where class_id = ${classId}`;
}

/** The page has asked about full names already. What is left is nobody's to decide. */
const isAlike = (name: string, others: Student[]) =>
  whatIsWrong(
    name,
    others.map((other) => other.name),
    new Set([name]),
  ) !== null;

/**
 * Only the version before this one reads the time, in case it comes back. To it, the plan is newer than
 * the published one now.
 */
const planHasChanged = (sql: ISql, classId: number) => sql`
  update drafts set saved_at = clock_timestamp() where class_id = ${classId}`;

/** Null if the teacher has no such class, as for everything here. The new student waits for a seat. */
export function addStudent(
  sql: Sql,
  teacherId: TeacherId,
  { classId, name }: NewStudent,
): Promise<{ id: StudentId } | "alike" | "full" | null> {
  return sql.begin(async (tx) => {
    const students = await lockStudents(tx, teacherId, classId);
    if (!students) return null;
    if (isAlike(name, students)) return "alike";
    if (students.length >= MOST_STUDENTS) return "full";
    const [added] = await tx<{ id: StudentId }[]>`
      insert into students (class_id, name) values (${classId}, ${name}) returning id`;
    await planHasChanged(tx, classId);
    return { id: added!.id };
  });
}

export function renameStudent(
  sql: Sql,
  teacherId: TeacherId,
  { classId, studentId, name }: NewName,
): Promise<true | "alike" | null> {
  return sql.begin(async (tx) => {
    const students = await lockStudents(tx, teacherId, classId);
    if (!students?.some(({ id }) => id === studentId)) return null;
    const others = students.filter(({ id }) => id !== studentId);
    if (isAlike(name, others)) return "alike";
    await tx`update students set name = ${name} where id = ${studentId}`;
    await planHasChanged(tx, classId);
    return true;
  });
}

/** Leaves an empty chair. Gives what is gone, so it can be undone. */
export function removeStudent(
  sql: Sql,
  teacherId: TeacherId,
  { classId, studentId }: StudentInClass,
): Promise<Removed | null> {
  return sql.begin(async (tx) => {
    const students = await lockStudents(tx, teacherId, classId);
    const student = students?.find(({ id }) => id === studentId);
    if (!student) return null;
    const room = await lockRoom(tx, teacherId, classId);
    // A plan that is being saved right now is saved first, so this is where they sit in the newest one.
    const [draft] = await tx<{ place: number | null; isLocked: boolean }[]>`
      select array_position(seats, ${studentId}::uuid) as place,
        ${studentId}::uuid = any(locked) as "isLocked"
      from drafts where class_id = ${classId} for update`;
    const rules = await tx<{ mate: StudentId; kind: "apart" | "together" }[]>`
      select case one when ${studentId}::uuid then other else one end as mate, kind
      from rules where class_id = ${classId} and ${studentId}::uuid in (one, other)`;
    await tx`delete from students where id = ${studentId}`;
    await tx`
      update drafts
      set seats = array_replace(seats, ${studentId}::uuid, null),
        locked = array_remove(locked, ${studentId}::uuid)
      where class_id = ${classId}`;
    await planHasChanged(tx, classId);
    const mates = (wanted: string) =>
      rules.filter(({ kind }) => kind === wanted).map(({ mate }) => mate);
    const place = draft?.place ?? null;
    const position = place === null ? 0 : Math.ceil(place / 2);
    const table = room?.tables[position - 1];
    return {
      student,
      place,
      ...(table && { tableKey: tableKey(table, position) }),
      isLocked: draft?.isLocked ?? false,
      apart: mates("apart"),
      together: mates("together"),
    };
  });
}

/**
 * Undoes a removal. Everyone else stays where they are, so a seat that is taken by now is not given
 * back, and then the lock on it isn't either. Neither are rules about someone who has left, or who
 * has another partner now. Saying it twice changes nothing more.
 */
export function restoreStudent(
  sql: Sql,
  teacherId: TeacherId,
  { classId, student, place, tableKey: key, isLocked, apart, together }: Returning,
): Promise<true | "alike" | "full" | null> {
  return sql.begin(async (tx) => {
    const students = await lockStudents(tx, teacherId, classId);
    if (!students) return null;
    if (students.some(({ id }) => id === student.id)) return true;
    if (isAlike(student.name, students)) return "alike";
    if (students.length >= MOST_STUDENTS) return "full";
    const room = await lockRoom(tx, teacherId, classId);
    const [added] = await tx`
      insert into students (id, class_id, name) values (${student.id}, ${classId}, ${student.name})
      on conflict (id) do nothing returning id`;
    // Somebody in another class has that number, so it never came from here.
    if (!added) return null;
    const mates = [...apart, ...together];
    const kinds = mates.map((_, i) => (i < apart.length ? "apart" : "together"));
    await tx`
      insert into rules (class_id, one, other, kind)
      select ${classId}, least(students.id, ${student.id}), greatest(students.id, ${student.id}), kind
      from unnest(${mates}::uuid[], ${kinds}::text[]) as old (mate, kind)
      join students on students.id = mate and class_id = ${classId}
      where mate <> ${student.id} and (kind = 'apart' or not exists (
        select from rules
        where class_id = ${classId} and rules.kind = 'together' and mate in (one, other)
      ))
      on conflict do nothing`;
    const position = room?.tables.findIndex((table, i) => tableKey(table, i + 1) === key) ?? -1;
    const seat =
      place === null || !room
        ? null
        : key === undefined && room.tableVersion === 0
          ? place
          : position < 0
            ? null
            : position * 2 + (place % 2 === 0 ? 2 : 1);
    await tx`
      update drafts set seats[${seat}::int] = ${student.id},
        locked = case when ${isLocked} then array_append(locked, ${student.id}::uuid) else locked end
      where class_id = ${classId} and ${seat}::int between 1 and cardinality(seats)
        and seats[${seat}::int] is null and array_position(seats, ${student.id}::uuid) is null`;
    await planHasChanged(tx, classId);
    return true;
  });
}

import type { Sql } from "postgres";
import { classSummaries, type ClassSummary } from "./classes";
import type { TeacherId } from "./login";
import type { PublishedPlan } from "./published-plan";
import { studentCopy } from "./student-copy";

/** What the class can see in the show: the same as on their own page, and nothing else. */
export type ShowPlan = PublishedPlan;

/** The plan is null when it can't be played. Why is never told, because the class is watching. */
export type Show = { name: string; plan: ShowPlan | null };

/** True when everyone has a seat. Goes with `classes`, `rooms` and `drafts`. */
const isPlayable = (sql: Sql) => sql`(
  exists (select from students where class_id = classes.id)
  and not exists (
    select from students
    where class_id = classes.id and id <> all(array_remove(drafts.seats, null))
  )
  and cardinality(drafts.seats) = jsonb_array_length(rooms.tables) * 2
)`;

/** What the teacher's tab with the shows needs. Null if the teacher has no such class. */
export async function loadShowTab(sql: Sql, teacherId: TeacherId, classId: number) {
  const [tab] = await sql<{ classes: ClassSummary[]; isReady: boolean }[]>`
    select ${classSummaries(sql, teacherId)} as classes,
      coalesce(${isPlayable(sql)}, false) as "isReady"
    from classes
    join rooms on rooms.id = classes.room_id
    left join drafts on drafts.class_id = classes.id
    where classes.id = ${classId} and classes.teacher_id = ${teacherId}`;
  return tab ?? null;
}

/**
 * The newest plan of a class, also one that isn't published. Null if the teacher has no such class,
 * also when it is somebody else's. It is made of the students' copy, so that neither rules nor locks
 * can get along.
 */
export async function loadShow(
  sql: Sql,
  teacherId: TeacherId,
  classId: number,
): Promise<Show | null> {
  const [show] = await sql<Show[]>`
    select classes.name,
      case when ${isPlayable(sql)} then ${studentCopy(sql)} end as plan
    from classes
    join rooms on rooms.id = classes.room_id
    left join drafts on drafts.class_id = classes.id
    where classes.id = ${classId} and classes.teacher_id = ${teacherId}`;
  return show ?? null;
}

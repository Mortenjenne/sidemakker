import type { ISql } from "postgres";
import type { TeacherId } from "./login";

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

const danish = new Intl.Collator("da");

export function byStudentName(a: { name: string }, b: { name: string }) {
  return danish.compare(a.name, b.name);
}

export async function loadRoster(sql: ISql, teacherId: TeacherId, classId: number) {
  const [roster] = await sql<
    { classes: ClassSummary[]; students: { id: string; name: string }[] }[]
  >`
    select ${classSummaries(sql, teacherId)} as classes,
      coalesce((
        select jsonb_agg(jsonb_build_object('id', id, 'name', name))
        from students where class_id = classes.id
      ), '[]') as students
    from classes where id = ${classId} and teacher_id = ${teacherId}`;
  if (!roster) return null;
  return { classes: roster.classes, students: roster.students.toSorted(byStudentName) };
}

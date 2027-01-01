import type { ISql } from "postgres";

export type ClassSummary = { id: number; name: string };

export function loadClasses(sql: ISql) {
  return sql<ClassSummary[]>`select id, name from classes order by id`;
}

/** Puts the sidebar summaries in the same round trip as the class being opened. */
export function classSummaries(sql: ISql) {
  return sql`(select jsonb_agg(jsonb_build_object('id', id, 'name', name) order by id) from classes)`;
}

const danish = new Intl.Collator("da");

export function byStudentName(a: { name: string }, b: { name: string }) {
  return danish.compare(a.name, b.name);
}

export async function loadRoster(sql: ISql, classId: number) {
  const [roster] = await sql<
    { classes: ClassSummary[]; students: { id: string; name: string }[] }[]
  >`
    select ${classSummaries(sql)} as classes,
      coalesce((
        select jsonb_agg(jsonb_build_object('id', id, 'name', name))
        from students where class_id = classes.id
      ), '[]') as students
    from classes where id = ${classId}`;
  if (!roster) return null;
  return { classes: roster.classes, students: roster.students.toSorted(byStudentName) };
}

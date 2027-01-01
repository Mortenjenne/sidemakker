import type { Sql } from "postgres";
import { newClassCode } from "./class-code";
import { lockClass } from "./classes";
import type { TeacherId } from "./login";
import { saveDraft, type NewPlan } from "./planner";

/**
 * Saves the plan and makes the copy that the students see, both or neither. Gives the class's code,
 * which is made the first time and then stays the same, or null if the plan can't be right. That goes
 * for a plan without everyone too: the page that sent it may not know of a student who is new.
 */
export async function publish(
  sql: Sql,
  teacherId: TeacherId,
  plan: NewPlan,
): Promise<string | null> {
  return sql.begin(async (tx) => {
    if (!(await lockClass(tx, teacherId, plan.classId))) return null;
    const [leftOut] = await tx`
      select from students where class_id = ${plan.classId} and id <> all(array_remove(${plan.seats}::uuid[], null))
      limit 1`;
    if (leftOut) return null;
    if (!(await saveDraft(tx, teacherId, plan))) return null;
    // Only names, tables, seats and the room are copied. Nothing else may be added here.
    const [row] = await tx<{ code: string }[]>`
      insert into published (class_id, code, published_at, plan)
      select classes.id, ${newClassCode()}, clock_timestamp(), jsonb_build_object(
        'room', jsonb_build_object('width', rooms.width, 'depth', rooms.depth),
        'tables', (
          select jsonb_agg(
            jsonb_build_object('x', spot->'x', 'y', spot->'y', 'names', jsonb_build_array(
              (select name from students where id = drafts.seats[place * 2 - 1]),
              (select name from students where id = drafts.seats[place * 2])
            )) order by place
          )
          from jsonb_array_elements(rooms.tables) with ordinality as all_tables (spot, place)
        )
      )
      from classes
      join rooms on rooms.id = classes.room_id
      join drafts on drafts.class_id = classes.id
      where classes.id = ${plan.classId} and classes.teacher_id = ${teacherId}
      on conflict (class_id) do update set plan = excluded.plan, published_at = excluded.published_at
      returning code`;
    return row?.code ?? null;
  });
}

/**
 * Gives the class another code, so the old one stops working at once. Gives the code that the class
 * has afterwards, or null if it has no published plan. If the old code was replaced already, nothing
 * is changed: a teacher who never got the answer can ask again, and the code they see is the right one.
 */
export function replaceCode(
  sql: Sql,
  teacherId: TeacherId,
  { classId, code }: { classId: number; code: string },
): Promise<string | null> {
  return sql.begin(async (tx) => {
    // Publishing waits for this, and gives the new code afterwards.
    if (!(await lockClass(tx, teacherId, classId))) return null;
    const [row] = await tx<{ code: string }[]>`
      update published set code = case when code = ${code} then ${newClassCode()} else code end
      where class_id = ${classId}
      returning code`;
    return row?.code ?? null;
  });
}

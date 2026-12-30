import type { Sql } from "postgres";
import { newClassCode } from "./class-code";
import { saveDraft, type Seats } from "./planner";

/**
 * Saves the plan and makes the copy that the students see, both or neither. Gives the class's code,
 * which is made the first time and then stays the same, or null if the plan can't be right.
 */
export async function publish(sql: Sql, classId: number, seats: Seats): Promise<string | null> {
  return sql.begin(async (tx) => {
    if (!(await saveDraft(tx, classId, seats))) return null;
    // Only names, tables, seats and the room are copied. Nothing else may be added here.
    const [row] = await tx<{ code: string }[]>`
      insert into published (class_id, code, plan)
      select classes.id, ${newClassCode()}, jsonb_build_object(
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
      where classes.id = ${classId}
      on conflict (class_id) do update set plan = excluded.plan, published_at = now()
      returning code`;
    return row?.code ?? null;
  });
}

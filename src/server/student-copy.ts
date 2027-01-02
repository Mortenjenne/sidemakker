import type { ISql } from "postgres";

/**
 * What the students would see if the class was published now. For a query with `classes`, its `rooms`
 * and its `drafts`. Only names, tables, seats and the room are copied. Nothing else may be added here.
 * A table that faces the board has no angle, so a plan from before tables could be turned is the same.
 */
export const studentCopy = (sql: ISql) => sql`jsonb_build_object(
  'room', jsonb_build_object('width', rooms.width, 'depth', rooms.depth),
  'tables', (
    select jsonb_agg(
      jsonb_build_object('x', spot->'x', 'y', spot->'y', 'names', jsonb_build_array(
        (select name from students where id = drafts.seats[place * 2 - 1]),
        (select name from students where id = drafts.seats[place * 2])
      )) || case
        when spot->'angle' is null then '{}' else jsonb_build_object('angle', spot->'angle')
      end || case
        when (spot->>'number')::int <> place then jsonb_build_object('number', spot->'number')
        else '{}'
      end order by place
    )
    from jsonb_array_elements(rooms.tables) with ordinality as all_tables (spot, place)
  )
)`;

/**
 * True if publishing again would change nothing for the students. The plans themselves are compared,
 * because the server's clock can be set back. Someone who waits for a seat is missing in both, but
 * the published plan is an old one all the same. For a query with `published` too.
 */
export const isNewest = (sql: ISql) => sql`(
  published.plan = ${studentCopy(sql)}
  and not exists (
    select from students where class_id = classes.id and id <> all(array_remove(drafts.seats, null))
  )
)`;

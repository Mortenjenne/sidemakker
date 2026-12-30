import postgres from "postgres";
import { databaseServer } from "../scripts/fresh-database.mjs";

/** A copy of one of the made-up classes, so tests that run at the same time don't share a plan. */
export async function classOfItsOwn(like: string): Promise<string> {
  const sql = postgres(`${databaseServer}/sidemakker_e2e_test`, { max: 1 });
  try {
    return await sql.begin(async (tx) => {
      const [copy] = await tx<{ id: number }[]>`
        insert into classes (name, room_id)
        select 'Copy', room_id from classes where name = ${like} returning id`;
      const [original] = await tx<{ id: number }[]>`select id from classes where name = ${like}`;
      const from = original!.id;
      const to = copy!.id;
      await tx`insert into students (class_id, name)
        select ${to}, name from students where class_id = ${from}`;
      await tx`insert into rules (class_id, one, other, kind)
        select ${to}, least(a2.id, b2.id), greatest(a2.id, b2.id), kind
        from rules
        join students a on a.id = one join students a2 on a2.class_id = ${to} and a2.name = a.name
        join students b on b.id = other join students b2 on b2.class_id = ${to} and b2.name = b.name
        where rules.class_id = ${from}`;
      return `/laerer?klasse=${to}`;
    });
  } finally {
    await sql.end();
  }
}

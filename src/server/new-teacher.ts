import type { Sql } from "postgres";
import { setTeacher } from "../../scripts/teacher.mjs";
import type { TeacherId } from "./login";

/** Only for tests: makes an account in the same way as the command, and gives its number. */
export async function newTeacher(sql: Sql, email: string): Promise<TeacherId> {
  await setTeacher(sql, email, "en lang kode kun til test");
  const [teacher] = await sql<{ id: TeacherId }[]>`select id from teacher where email = ${email}`;
  return teacher!.id;
}

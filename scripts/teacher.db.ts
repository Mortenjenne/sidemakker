import { spawn } from "node:child_process";
import { join } from "node:path";
import postgres from "postgres";
import { afterAll, beforeAll, expect, test } from "vitest";
import { findTeacher, logIn } from "../src/server/login";
import { freshDatabase } from "./fresh-database.mjs";

let url: string;
let sql: postgres.Sql;

beforeAll(async () => {
  url = await freshDatabase("sidemakker_command_test");
  sql = postgres(url, { onnotice: () => {} });
});
afterAll(() => sql.end());

/** Runs the command as on the server, with the password sent to it instead of typed. */
async function command(password: string, email = "Laerer@example.com\n") {
  const script = join(import.meta.dirname, "teacher.mjs");
  const run = spawn(process.execPath, [script], { env: { ...process.env, DATABASE_URL: url } });
  let said = "";
  for (const stream of [run.stdout, run.stderr]) {
    stream.setEncoding("utf8").on("data", (text: string) => (said += text));
  }
  run.stdin.end(email + password);
  const code = await new Promise<number | null>((resolve) => run.on("close", resolve));
  return { code, said };
}

test("makes the account, gives it a new password, and never says what it is", async () => {
  const first = await command("den første lange sætning\n");
  expect(first).toMatchObject({ code: 0, said: expect.stringContaining("new account") });
  const device = await logIn(
    sql,
    { email: "laerer@example.com", password: "den første lange sætning" },
    "a",
  );
  if (typeof device === "string") throw new Error(`The right password gave ${device}`);

  // From Windows, where a line ends in another way.
  const second = await command("den anden lange sætning\r\n", "laerer@example.com\r\n");
  expect(second).toMatchObject({ code: 0, said: expect.stringContaining("new password") });
  expect(await findTeacher(sql, device.key)).toBe(null);
  expect(
    await logIn(sql, { email: "laerer@example.com", password: "den første lange sætning" }, "b"),
  ).toBe("wrong");
  expect(
    await logIn(sql, { email: "laerer@example.com", password: "den anden lange sætning" }, "c"),
  ).toEqual({ key: expect.stringMatching(/^[\w-]{43}$/) });
  expect(first.said + second.said).not.toContain("lange sætning");
});

test("the first account gets the classes that are there, and the next one gets none", async () => {
  const another = await command("en kollegas egen lange kode", "kollega@example.com\n");
  expect(another).toMatchObject({ code: 0, said: expect.stringContaining("new account") });
  const owners = await sql`
    select email, count(classes.id)::int as classes
    from teacher left join classes on teacher_id = teacher.id group by email order by email`;
  expect([...owners]).toEqual([
    { email: "kollega@example.com", classes: 0 },
    { email: "laerer@example.com", classes: 4 },
  ]);
  // A class without an owner, if there ever is one, isn't handed to whoever comes next.
  await sql`insert into classes (name, room_id) select 'Forgotten', min(id) from rooms`;
  await command("en tredje lærers lange kode", "tredje@example.com\n");
  const [forgotten] = await sql`select teacher_id as id from classes where name = 'Forgotten'`;
  expect(forgotten).toEqual({ id: null });
});

test("refuses a password that is too short, or that could never be typed on the page", async () => {
  await command("den der virker i forvejen");
  for (const wrong of [
    "",
    "nitten tegn er kort",
    "å".repeat(1_001),
    "to linjer med\nen lang kode",
  ]) {
    const { code, said } = await command(wrong);
    expect(code, wrong.slice(0, 30)).toBe(1);
    expect(said).toContain("The password");
  }
  for (const email of ["\n", "laerer\n", "a b@example.com\n", ""]) {
    const { code, said } = await command("en helt fin lang sætning", email);
    expect(code, email).toBe(1);
    expect(said).toContain("The email");
  }
  expect(
    await logIn(sql, { email: "laerer@example.com", password: "den der virker i forvejen" }, "d"),
  ).toEqual({ key: expect.stringMatching(/^[\w-]{43}$/) });
});

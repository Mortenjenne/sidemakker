import { spawnSync } from "node:child_process";
import { databaseServer } from "../scripts/fresh-database.mjs";
import { makeClassForTeacher } from "./made-up";
import { COLLEAGUE, EMAIL, LOGGED_IN, PASSWORD, TEACHER_WITH_CLASS, THEIR_CLASS } from "./teacher";
import { expect, test } from "./test";

test("teachers get accounts from the command, and the first one logs in", async ({ page }) => {
  for (const email of [EMAIL, COLLEAGUE, TEACHER_WITH_CLASS]) {
    const { status } = spawnSync(process.execPath, ["scripts/teacher.mjs"], {
      input: `${email}\n${PASSWORD}`,
      env: { ...process.env, DATABASE_URL: `${databaseServer}/sidemakker_e2e_test` },
    });
    expect(status).toBe(0);
  }

  await makeClassForTeacher(TEACHER_WITH_CLASS, THEIR_CLASS);
  await page.goto("/laerer");
  await page.getByLabel("E-mail").fill(EMAIL);
  await page.getByLabel("Adgangskode").fill(PASSWORD);
  await page.getByRole("button", { name: "Log ind" }).click();
  await expect(page.getByRole("heading", { name: "Hvem sidder hvor?" })).toBeVisible();
  await page.context().storageState({ path: LOGGED_IN });
});

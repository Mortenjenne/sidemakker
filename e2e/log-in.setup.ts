import { spawnSync } from "node:child_process";
import { databaseServer } from "../scripts/fresh-database.mjs";
import { COLLEAGUE, EMAIL, LOGGED_IN, PASSWORD } from "./teacher";
import { expect, test } from "./test";

test("two teachers get an account from the command, and the first one logs in", async ({
  page,
}) => {
  for (const email of [EMAIL, COLLEAGUE]) {
    const { status } = spawnSync(process.execPath, ["scripts/teacher.mjs"], {
      input: `${email}\n${PASSWORD}`,
      env: { ...process.env, DATABASE_URL: `${databaseServer}/sidemakker_e2e_test` },
    });
    expect(status).toBe(0);
  }

  await page.goto("/laerer");
  await page.getByLabel("E-mail").fill(EMAIL);
  await page.getByLabel("Adgangskode").fill(PASSWORD);
  await page.getByRole("button", { name: "Log ind" }).click();
  await expect(page.getByRole("heading")).toHaveText("Hvem sidder hvor?");
  await page.context().storageState({ path: LOGGED_IN });
});

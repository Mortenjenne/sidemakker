import { makeClassForTeacher } from "./made-up";
import {
  codeBox,
  COLLEAGUE,
  EMAIL,
  givePassword,
  KNOWN_DEVICE,
  LOGGED_IN,
  makeTeacher,
  phoneCode,
  TEACHER_WITH_CLASS,
  THEIR_CLASS,
} from "./teacher";
import { expect, test } from "./test";

test("teachers get accounts from the command, and all confirm the same computer", async ({
  page,
}) => {
  // The first account gets the made-up classes.
  for (const email of [EMAIL, COLLEAGUE, TEACHER_WITH_CLASS]) makeTeacher(email);
  await makeClassForTeacher(TEACHER_WITH_CLASS, THEIR_CLASS);

  const logOut = page.getByRole("button", { name: "Log ud" });
  for (const email of [COLLEAGUE, TEACHER_WITH_CLASS, EMAIL]) {
    await page.goto("/laerer");
    await givePassword(page, email);
    await codeBox(page).fill(phoneCode());
    await page.keyboard.press("Enter");
    await expect(logOut).toBeVisible();
    if (email === EMAIL) await page.context().storageState({ path: LOGGED_IN });
    await page.waitForLoadState();
    // Not the last one, because those cookies are used by the other tests.
    if (email !== EMAIL) await logOut.click();
  }
  await page.context().clearCookies({ name: "sidemakker" });
  await page.context().storageState({ path: KNOWN_DEVICE });
});

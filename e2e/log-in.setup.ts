import { makeClassForTeacher } from "./made-up";
import {
  codeBox,
  COLLEAGUE,
  EMAIL,
  givePassword,
  knownDevice,
  LOGGED_IN,
  makeTeacher,
  phoneCode,
  TEACHER_WITH_CLASS,
  THEIR_CLASS,
} from "./teacher";
import { expect, test, type Page } from "./test";

test("teachers get accounts from the command, and all confirm the same two devices", async ({
  browser,
}) => {
  // The first account gets the made-up classes.
  for (const email of [EMAIL, COLLEAGUE, TEACHER_WITH_CLASS]) makeTeacher(email);
  await makeClassForTeacher(TEACHER_WITH_CLASS, THEIR_CLASS);

  // A code only works once, so the second device uses the next one.
  for (const [later, size] of ["phone", "computer"].entries()) {
    const context = await browser.newContext({ storageState: undefined });
    await confirmForAll(await context.newPage(), later);
    await context.storageState({ path: LOGGED_IN });
    await context.clearCookies({ name: "sidemakker" });
    await context.storageState({ path: knownDevice(size) });
    await context.close();
  }
});

async function confirmForAll(page: Page, later: number) {
  const logOut = page.getByRole("button", { name: "Log ud" });
  for (const email of [COLLEAGUE, TEACHER_WITH_CLASS, EMAIL]) {
    await page.goto("/teacher");
    await givePassword(page, email);
    await codeBox(page).fill(phoneCode(later));
    await page.keyboard.press("Enter");
    await expect(logOut).toBeVisible();
    await page.waitForLoadState();
    // Not the last one, because the other tests use that login.
    if (email !== EMAIL) await logOut.click();
  }
}

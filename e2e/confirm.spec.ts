import { codeBox, givePassword, makeTeacher, phoneCode } from "./teacher";
import { expect, test, type Page } from "./test";

test.describe.configure({ mode: "default" });
// Everyone here starts on a device that nobody has seen before.
test.use({ storageState: { cookies: [], origins: [] } });

const confirm = (page: Page) => page.getByRole("button", { name: "Bekræft" });
const logOut = (page: Page) => page.getByRole("button", { name: "Log ud" });
const message = (page: Page) => page.getByRole("main").getByRole("alert");

/** A teacher for one test in one size, because a code only works once. */
function teacherFor(name: string): string {
  const email = `${name}-${test.info().project.name}@example.com`;
  makeTeacher(email);
  return email;
}

/** Other digits than every code that could be right just now. */
function wrongCode(): string {
  const right = [-1, 0, 1, 2].map(phoneCode);
  return ["111111", "222222", "333333", "444444", "555555"].find((code) => !right.includes(code))!;
}

test("a new device needs a code once, and then only the password", async ({ page, hasTouch }) => {
  const email = teacherFor("ny-enhed");
  await page.goto("/laerer?fane=elever");
  await givePassword(page, email);
  await expect(page.getByRole("heading", { name: "Er det dig?" })).toBeVisible();
  await expect(codeBox(page)).toBeFocused();
  expect((await page.goto("/laerer"))?.status()).toBe(401);

  const press = () => (hasTouch ? confirm(page).tap() : confirm(page).click());
  await press();
  await expect(message(page)).toHaveText("Skriv de seks cifre fra din telefon.");
  await codeBox(page).fill(wrongCode());
  await press();
  await expect(message(page)).toContainText("Koden passer ikke");
  await expect(codeBox(page)).toHaveAccessibleDescription(/passer ikke/);
  await expect(codeBox(page)).toHaveValue("");
  expect((await page.request.get("/laerer")).status()).toBe(401);

  // With the space that a phone shows in the middle.
  await codeBox(page).fill(phoneCode().replace(/^.../, "$& "));
  await press();
  await expect(logOut(page)).toBeVisible();
  await page.waitForLoadState();

  await logOut(page).click();
  await givePassword(page, email);
  await expect(logOut(page)).toBeVisible();
});

test("a code that has been used is refused on the next device", async ({ page, browser }) => {
  const email = teacherFor("brugt-kode");
  const code = phoneCode();
  const second = await (await browser.newContext({ storageState: undefined })).newPage();
  for (const device of [page, second]) {
    await device.goto("/laerer");
    await givePassword(device, email);
    await codeBox(device).fill(code);
    await device.keyboard.press("Enter");
    if (device === page) await expect(logOut(device)).toBeVisible();
    else await expect(message(device)).toContainText("den er brugt");
  }
  await second.context().close();
});

test("after five wrong codes the right one is refused too, and there is a way back", async ({
  page,
}) => {
  const email = teacherFor("mange-koder");
  await page.goto("/laerer?klasse=2");
  await givePassword(page, email);
  for (let i = 0; i < 5; i++) {
    const answer = page.waitForResponse((response) => response.url().endsWith("/login/code"));
    await codeBox(page).fill(wrongCode());
    await page.keyboard.press("Enter");
    await answer;
    await expect(codeBox(page)).toHaveValue("");
  }
  await codeBox(page).fill(phoneCode());
  await page.keyboard.press("Enter");
  await expect(message(page)).toContainText("Vent et kvarter");

  await page.getByRole("button", { name: "Start forfra" }).click();
  await expect(page.getByLabel("Adgangskode")).toBeVisible();
  await expect(page).toHaveURL("/laerer?klasse=2");
});

test.describe("before the JavaScript has arrived", () => {
  test.use({ javaScriptEnabled: false });

  test("the code works with the keyboard alone, and nothing scrolls sideways", async ({ page }) => {
    const email = teacherFor("uden-script");
    await page.goto("/laerer");
    await givePassword(page, email);
    await expect(codeBox(page)).toBeFocused();
    await page.keyboard.type(phoneCode());
    await page.keyboard.press("Tab");
    await expect(confirm(page)).toBeFocused();
    await expect(confirm(page)).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("button", { name: "Start forfra" })).toBeInViewport({ ratio: 1 });
    const size = await page.locator("html").evaluate((html) => html.scrollWidth - html.clientWidth);
    expect(size).toBe(0);
    await page.keyboard.press("Enter");
    await expect(logOut(page)).toBeVisible();
  });
});

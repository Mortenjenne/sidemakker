import { classOfItsOwn } from "./made-up";
import {
  COLLEAGUE,
  EMAIL,
  givePassword,
  knownDevice,
  PASSWORD,
  TEACHER_WITH_CLASS,
  THEIR_CLASS,
} from "./teacher";
import { expect, test, type Page } from "./test";

// The app checks a few passwords at a time and turns the rest away. One test at a time in each of the
// two sizes stays within that.
test.describe.configure({ mode: "default" });
// Nobody is logged in here, but the device has been confirmed with a code before.
test.use({
  // Playwright reads what a fixture needs from this pattern, also when it needs nothing.
  // oxlint-disable-next-line no-empty-pattern
  storageState: async ({}, use, { project }) => use(knownDevice(project.name)),
});

const email = (page: Page) => page.getByLabel("E-mail");
const box = (page: Page) => page.getByLabel("Adgangskode");
const button = (page: Page) => page.getByRole("button", { name: "Log ind" });
const logOut = (page: Page) => page.getByRole("button", { name: "Log ud" });
const message = (page: Page) => page.getByRole("main").getByRole("alert");
const planner = (page: Page) => page.getByRole("heading", { name: "Hvem sidder hvor?" });

async function logIn(page: Page, address = "/teacher", who = EMAIL) {
  await page.goto(address);
  await givePassword(page, who);
  await expect(logOut(page)).toBeVisible();
  // Seen is not ready: a press before the scripts have arrived does nothing.
  await page.waitForLoadState();
}

test("a wrong password gets a friendly answer, and the right one opens the class I asked for", async ({
  page,
  hasTouch,
}) => {
  const address = await classOfItsOwn("Ulige antal");
  const response = await page.goto(address);
  expect(response?.status()).toBe(401);
  await expect(email(page)).toBeFocused();
  await email(page).fill(EMAIL);
  await box(page).fill("ikke den rigtige adgangskode");
  await (hasTouch ? button(page).tap() : button(page).click());
  await expect(message(page)).toHaveText("E-mail og adgangskode passer ikke sammen. Prøv igen.");
  // The email is still there, so only the password has to be typed again. It isn't in the address.
  await expect(email(page)).toHaveValue(EMAIL);
  expect(page.url()).not.toContain("example");
  await expect(box(page)).toBeFocused();
  await expect(box(page)).toHaveAccessibleDescription(/passer ikke/);
  await expect(box(page)).toHaveValue("");

  await button(page).click();
  await expect(message(page)).toHaveText("Skriv både din e-mail og din adgangskode.");

  // The message can be seen a moment before the box is ready, and the first letters would be lost.
  await expect(box(page)).toBeFocused();
  await page.keyboard.type(PASSWORD);
  await page.keyboard.press("Enter");
  await expect(planner(page)).toBeVisible();
  await expect(page).toHaveURL(address);
  await expect(page.getByRole("listitem")).toHaveCount(23);
});

test("the login page has the teacher's own font, and no script", async ({ page }) => {
  await page.goto("/teacher");
  const fonts = await page.evaluate(async () =>
    (await document.fonts.load('1em "Geist Sans"')).map(({ status }) => status),
  );
  expect(fonts).toEqual(["loaded"]);
  await expect(page.locator("script")).toHaveCount(0);
});

test("the teacher is still logged in after the browser has been closed", async ({
  page,
  browser,
}) => {
  await logIn(page);
  // Only cookies with a date are kept when a browser closes.
  const { cookies } = await page.context().storageState();
  const kept = cookies.filter(
    ({ httpOnly, expires }) => httpOnly && expires > Date.now() / 1_000 + 30 * 24 * 60 * 60,
  );
  expect(kept.map(({ name }) => name).toSorted()).toEqual(["sidemakker", "sidemakker-known"]);
  for (const cookie of kept) expect(cookie).toMatchObject({ sameSite: "Lax" });
  await page.context().close();

  const reopened = await browser.newContext({ storageState: { cookies: kept, origins: [] } });
  const again = await reopened.newPage();
  await again.goto("/teacher");
  await expect(planner(again)).toBeVisible();
  await reopened.close();
});

test("after logging out the old cookie is refused, and going back shows no names", async ({
  page,
}) => {
  await logIn(page);
  await expect(page.getByText("Alma")).toBeVisible();
  const before = await page.context().cookies();
  await logOut(page).click();
  await expect(box(page)).toBeVisible();
  const left = (await page.context().cookies()).filter(({ httpOnly }) => httpOnly);
  expect(left.map(({ name }) => name)).toEqual(["sidemakker-known"]);

  await page.goBack();
  await expect(box(page)).toBeVisible();
  await expect(page.getByText("Alma")).toHaveCount(0);

  await page.context().addCookies(before);
  const response = await page.goto("/teacher");
  expect(response?.status()).toBe(401);
  await expect(page.getByText("Alma")).toHaveCount(0);
});

test("logging out asks first while a plan isn't saved", async ({ page }) => {
  await logIn(page, await classOfItsOwn("Eksempel"));
  await page.route("/teacher/api/save-plan", (route) => route.abort());
  await page.getByRole("button", { name: "Giv alle en plads" }).click();
  await expect(page.getByText("Planen blev ikke gemt")).toBeVisible();
  const asked = page.waitForEvent("dialog");
  const pressed = logOut(page).click();
  const dialog = await asked;
  expect(dialog.type()).toBe("beforeunload");
  await dialog.dismiss();
  await pressed;
  await expect(planner(page)).toBeVisible();

  await page.unroute("/teacher/api/save-plan");
  await page.getByRole("button", { name: "Gem igen" }).click();
  await expect(page.getByRole("status").first()).toContainText("Gemt.");
});

test("a page on another site can't log anyone in, or log the teacher out", async ({
  page,
  baseURL,
}) => {
  await logIn(page);
  // The same computer under another name is another site to the browser.
  const other = baseURL!.replace("localhost", "127.0.0.1");
  for (const address of ["/teacher/login/check", "/teacher/login/code", "/teacher/logout"]) {
    const trap = await page.context().newPage();
    await trap.route(`${other}/trap`, (route) =>
      route.fulfill({
        contentType: "text/html",
        body: `<form method="post" action="${baseURL}${address}">
          <input name="email" value="${EMAIL}"><input name="password" value="${PASSWORD}"><button>Vind</button></form>`,
      }),
    );
    await trap.goto(`${other}/trap`);
    const answer = trap.waitForResponse(baseURL + address);
    await trap.getByRole("button", { name: "Vind" }).click();
    expect((await answer).status()).toBe(403);
  }
  await page.goto("/teacher");
  await expect(planner(page)).toBeVisible();
});

test("a colleague has a page of their own, and can't open my class", async ({ page }) => {
  await logIn(page, "/teacher", COLLEAGUE);
  await expect(page.getByRole("heading")).toHaveText("Du har ingen klasser endnu");
  await page.getByRole("link", { name: "Ny klasse" }).click();
  await expect(page.getByRole("heading", { name: "Ny klasse" })).toBeVisible();
  await expect(page.getByText("Eksempel")).toHaveCount(0);
  for (const address of [await classOfItsOwn("Eksempel"), "/teacher/classes/1"]) {
    const response = await page.goto(address);
    expect(response?.status()).toBe(404);
    await expect(page.getByText("Alma")).toHaveCount(0);
  }
  await page.goto("/teacher");
  await logOut(page).click();
  await expect(email(page)).toBeVisible();
});

test("a colleague only sees their own class in the Plan and Elever sidebars", async ({
  page,
  hasTouch,
}) => {
  await logIn(page, "/teacher", TEACHER_WITH_CLASS);
  await expect(page.getByRole("heading", { name: THEIR_CLASS, level: 1 })).toBeVisible();

  const sidebar = page.getByRole("navigation", { name: "Klasser" });
  async function checkSidebar() {
    if (hasTouch) await page.getByRole("button", { name: "Klasser", exact: true }).click();
    await expect(sidebar.getByRole("link")).toHaveText([THEIR_CLASS]);
    if (hasTouch) await page.getByRole("button", { name: "Luk klasser" }).click();
  }
  await checkSidebar();
  await page.getByRole("link", { name: "Elever", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Elever", exact: true })).toBeVisible();
  // The menu on a phone opens when the scripts have come.
  await page.waitForLoadState();
  await checkSidebar();
  const foreign = await page.goto("/teacher/classes/1/students");
  expect(foreign?.status()).toBe(404);
  await expect(page.getByText("Alma", { exact: true })).toHaveCount(0);
});

test.describe("before the JavaScript has arrived", () => {
  test.use({ javaScriptEnabled: false });

  test("logging in and out works just the same", async ({ page }) => {
    await logIn(page);
    await logOut(page).click();
    await expect(box(page)).toBeVisible();
  });
});

test("works with the keyboard alone, and nothing scrolls sideways", async ({ page }) => {
  await page.goto("/teacher");
  await expect(email(page)).toBeFocused();
  await page.keyboard.type(EMAIL);
  await page.keyboard.press("Tab");
  await page.keyboard.type(PASSWORD);
  await page.keyboard.press("Tab");
  await expect(button(page)).toBeFocused();
  await expect(button(page)).toHaveCSS("outline-style", "solid");
  await expect(button(page)).toBeInViewport({ ratio: 1 });
  const extra = () =>
    page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
  expect(await extra()).toBe(0);
  await page.keyboard.press("Enter");
  await expect(planner(page)).toBeVisible();
  await expect(logOut(page)).toBeInViewport({ ratio: 1 });
  expect(await extra()).toBe(0);
});

import { classOfItsOwn } from "./made-up";
import { expect, test } from "./test";

test("the keyboard can switch class and open a bookmarkable list of students", async ({
  page,
  hasTouch,
}) => {
  const first = await classOfItsOwn("Eksempel", "Kastanje");
  const second = await classOfItsOwn("Ulige antal", "Birk");
  await page.goto(first);
  const classes = page.getByRole("navigation", { name: "Klasser" });
  if (hasTouch) {
    await expect(classes).toBeHidden();
    await page.getByRole("button", { name: "Klasser", exact: true }).press("Enter");
  }
  await classes
    .getByRole("link", { name: "Birk" })
    .and(page.locator(`[href="${second}"]`))
    .press("Enter");
  await expect(page).toHaveURL(second);
  await expect(page.getByRole("heading", { name: "Hvem sidder hvor?" })).toBeVisible();
  if (hasTouch) await expect(classes).toBeHidden();

  await page.getByRole("link", { name: "Elever", exact: true }).press("Enter");
  await expect(page.getByRole("heading", { name: "Elever", exact: true })).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveCount(23);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Elever", exact: true })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(second);

  if (!hasTouch) {
    await page.getByRole("button", { name: "Klasser", exact: true }).press("Enter");
    await expect(classes).toBeHidden();
    await page.reload();
    await expect(classes).toBeHidden();
  }
  await page.goto("/laerer");
  await expect(page).toHaveURL(second);
});

test("switching class during a save asks before leaving and Back can reopen the saved plan", async ({
  page,
  hasTouch,
}) => {
  const first = await classOfItsOwn("Eksempel", "Kornel");
  const second = await classOfItsOwn("Ulige antal", "Hassel");
  await page.goto(first);
  let release!: () => void;
  const wait = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("/laerer/gem", async (route) => {
    await wait;
    await route.continue();
  });
  const requested = page.waitForRequest("/laerer/gem");
  await page.getByRole("button", { name: "Giv alle en plads" }).click();
  await requested;
  const classes = page.getByRole("navigation", { name: "Klasser" });
  if (hasTouch) await page.getByRole("button", { name: "Klasser", exact: true }).tap();
  const next = classes
    .getByRole("link", { name: "Hassel" })
    .and(page.locator(`[href="${second}"]`));
  const warned = page.waitForEvent("dialog");
  const choosing = hasTouch ? next.tap() : next.click();
  const dialog = await warned;
  expect(dialog.type()).toBe("beforeunload");
  await dialog.dismiss();
  await choosing;
  await expect(page).toHaveURL(first);
  release();

  if (hasTouch) await page.getByRole("button", { name: "Luk klasser" }).tap();
  await expect(page.getByText("Gemt.", { exact: true })).toBeVisible();
  if (hasTouch) await page.getByRole("button", { name: "Klasser", exact: true }).tap();
  await (hasTouch ? next.tap() : next.click());
  await expect(page).toHaveURL(second);
  await page.goBack();
  await expect(page).toHaveURL(first);
  await expect(page.getByRole("button", { name: "Bland igen" })).toBeVisible();
});

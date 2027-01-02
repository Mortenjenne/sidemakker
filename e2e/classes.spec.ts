import { classOfItsOwn } from "./made-up";
import { expect, isListening, test } from "./test";

test("the keyboard can switch class and open a bookmarkable list of students", async ({
  page,
  hasTouch,
}) => {
  const first = await classOfItsOwn("Eksempel", "Kastanje");
  const second = await classOfItsOwn("Ulige antal", "Birk");
  await page.goto(first);
  await isListening(page);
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
    await isListening(page);
    const collapse = page.getByRole("button", { name: "Klasser", exact: true });
    const active = classes
      .getByRole("link", { name: "Birk" })
      .and(page.locator(`[href="${second}"]`));
    const expandedWidth = (await classes.boundingBox())!.width;
    await collapse.press("Enter");
    await expect(collapse).toHaveAttribute("aria-expanded", "false");
    await expect(active).toHaveAttribute("aria-current", "true");
    await expect(active.locator("svg")).toBeVisible();
    const activeLabel = active.locator("span");
    await expect(activeLabel).toHaveCSS("opacity", "0");
    await active.hover();
    await expect(activeLabel).toHaveCSS("opacity", "1");
    await page.mouse.move(0, 0);
    await active.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await expect(active).toBeFocused();
    await expect(activeLabel).toHaveCSS("opacity", "1");
    expect((await classes.boundingBox())!.width).toBeLessThan(expandedWidth);
    await page.reload();
    await expect(collapse).toHaveAttribute("aria-expanded", "false");
    await expect(active).toBeVisible();
    await classes
      .getByRole("link", { name: "Kastanje" })
      .and(page.locator(`[href="${first}"]`))
      .press("Enter");
    await expect(page).toHaveURL(first);
    await active.press("Enter");
    await expect(page).toHaveURL(second);
  }
  // The page remembers which class was opened when its scripts have run, which can take a moment.
  const remembered = async () =>
    (await page.context().cookies()).find(({ name }) => name === "last-class")?.value;
  await expect.poll(remembered).toBe(second.split("/").at(-1));
  await page.goto("/teacher");
  await expect(page).toHaveURL(second);
  // Bookmarks from when the addresses were in Danish.
  const number = first.split("/").at(-1);
  await page.goto(`/laerer?klasse=${number}`);
  await expect(page).toHaveURL(first);
  await page.goto(`/laerer?klasse=${number}&fane=elever`);
  await expect(page).toHaveURL(`${first}/students`);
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
  await page.route("/teacher/api/save-plan", async (route) => {
    await wait;
    await route.continue();
  });
  const requested = page.waitForRequest("/teacher/api/save-plan");
  await page.getByRole("button", { name: "Giv alle en plads" }).click();
  await requested;
  const classes = page.getByRole("navigation", { name: "Klasser" });
  if (hasTouch) await page.getByRole("button", { name: "Klasser", exact: true }).tap();
  const next = classes
    .getByRole("link", { name: "Hassel" })
    .and(page.locator(`[href="${second}"]`));
  await (hasTouch ? next.tap() : next.click());
  const warning = page
    .getByRole("alert")
    .filter({ hasText: "Gem planen, før du skifter klasse eller fane." });
  await expect(warning).toBeVisible();
  await expect(page).toHaveURL(first);
  release();

  await expect(page.getByText("Gemt.", { exact: true })).toBeVisible();
  let finishPublishing!: () => void;
  const waitForPublish = new Promise<void>((resolve) => {
    finishPublishing = resolve;
  });
  await page.route("/teacher/api/publish-plan", async (route) => {
    await waitForPublish;
    await route.continue();
  });
  const publishing = page.waitForRequest("/teacher/api/publish-plan");
  await page.getByRole("button", { name: "Udgiv", exact: true }).click();
  await publishing;
  if (hasTouch) await page.getByRole("button", { name: "Klasser", exact: true }).tap();
  await (hasTouch ? next.tap() : next.click());
  await expect(warning).toBeVisible();
  await expect(page).toHaveURL(first);
  finishPublishing();
  await expect(page.getByRole("link", { name: "Se siden" })).toBeVisible();
  if (hasTouch) await page.getByRole("button", { name: "Klasser", exact: true }).tap();
  await (hasTouch ? next.tap() : next.click());
  await expect(page).toHaveURL(second);
  await page.goBack();
  await expect(page).toHaveURL(first);
  await expect(page.getByRole("button", { name: "Bland igen" })).toBeVisible();
});

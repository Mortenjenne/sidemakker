import { classesInOwnRoom, withClassName } from "./made-up";
import { button, saved } from "./seats";
import { arrange, seatEveryone } from "./tables";
import { EMAIL } from "./teacher";
import { expect, test } from "./test";

test("the teacher sees who is logged in and where they are, and the whole email is nowhere", async ({
  page,
  hasTouch,
}) => {
  const { one } = await classesInOwnRoom();
  const answer = await page.goto(one);
  expect(await answer!.text()).not.toContain(EMAIL);
  const who = page.getByText(EMAIL.split("@")[0]!, { exact: true }).filter({ visible: true });
  // On a phone it is below the classes.
  if (hasTouch) await page.getByRole("button", { name: "Klasser", exact: true }).tap();
  await expect(who).toBeVisible();
  if (hasTouch) await page.getByRole("button", { name: "Luk klasser" }).tap();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Linde");
  for (const tab of ["Elever", "Regler", "Plan"]) {
    const link = page.getByRole("link", { name: tab, exact: true });
    await link.click();
    await expect(link).toHaveAttribute("aria-current", "page");
  }
});

test("the bar has space for a long class name, also on a small computer", async ({
  page,
  hasTouch,
}) => {
  const { one } = await classesInOwnRoom();
  await withClassName(one, "Matematik og naturfag for den store tiende årgang");
  for (const width of hasTouch ? [320, 375] : [900, 1024, 1280]) {
    await page.setViewportSize({ width, height: 700 });
    await page.goto(one);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(wide, `${width}`).toBe(width);
    for (const thing of [
      page.getByRole("link", { name: "Regler", exact: true }),
      button(page, "Log ud"),
    ])
      await expect(thing).toBeInViewport({ ratio: 1 });
    // A name that is cut off still has to say something.
    const name = (await page.getByRole("heading", { level: 1 }).boundingBox())!;
    expect(name.width, `${width}`).toBeGreaterThan(80);
  }
});

test("on a laptop the whole room, its measures and the buttons are on the screen at once", async ({
  page,
  hasTouch,
}) => {
  test.skip(hasTouch);
  const { one } = await classesInOwnRoom();
  await page.setViewportSize({ width: 1280, height: 650 });
  await seatEveryone(page, one);
  await saved(page);
  const isWhole = async (last: string) => {
    const tall = await page.evaluate(() => document.documentElement.scrollHeight);
    expect(tall).toBe(650);
    await expect(page.locator(".walls")).toBeInViewport({ ratio: 1 });
    const ends = page.getByText("8 m", { exact: true });
    await expect(ends).toHaveCount(2);
    for (const end of await ends.all()) await expect(end).toBeInViewport({ ratio: 1 });
    await expect(button(page, last)).toBeInViewport({ ratio: 1 });
  };
  await isWhole("Udgiv");
  await arrange(page);
  await isWhole("Færdig");
});

test("on a phone who is logged in is in the bar when no class is open", async ({
  page,
  hasTouch,
}) => {
  test.skip(!hasTouch);
  await page.goto("/teacher/classes/new");
  await expect(
    page.getByRole("banner").getByText(EMAIL.split("@")[0]!, { exact: true }),
  ).toBeInViewport();
});

test("undo is in line with the tabs, and the panel is there in a tall window too", async ({
  page,
  hasTouch,
}) => {
  test.skip(hasTouch);
  await seatEveryone(page, (await classesInOwnRoom()).one);
  for (const [width, height] of [
    [1024, 700],
    [1280, 800],
    [1280, 1300],
  ] as const) {
    await page.setViewportSize({ width, height });
    const tabs = (await page.getByRole("link", { name: "Plan", exact: true }).boundingBox())!;
    const undo = (await button(page, "Fortryd").boundingBox())!;
    const middle = (box: typeof tabs) => box.y + box.height / 2;
    expect(Math.abs(middle(tabs) - middle(undo)), `${width} x ${height}`).toBeLessThan(2);
    await expect(button(page, "Udgiv")).toBeInViewport({ ratio: 1 });
    const publish = (await button(page, "Udgiv").boundingBox())!;
    expect(publish.width, `${width} x ${height}`).toBeGreaterThan(190);
  }
});

test("the message about publishing covers none of the buttons for it", async ({
  page,
  hasTouch,
}) => {
  test.skip(hasTouch);
  await page.setViewportSize({ width: 1280, height: 650 });
  await seatEveryone(page, (await classesInOwnRoom()).one);
  await saved(page);
  await button(page, "Udgiv").click();
  const message = page.locator("[data-sonner-toast]");
  await expect(message).toBeVisible();
  const area = page.getByRole("region", { name: "Udgiv", exact: true });
  for (const thing of await area.locator("a, button").filter({ visible: true }).all())
    await thing.click({ trial: true });
  await expect(message).toBeVisible();
});

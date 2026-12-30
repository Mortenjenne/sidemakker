import { expect, test, type Page } from "@playwright/test";

const address = "/laerer";
const button = (page: Page) => page.getByRole("main").getByRole("button");
const seated = (page: Page) => page.locator(".desk .name b");
const waiting = (page: Page) => page.getByRole("listitem");

/** The names at each table, in the order they sit. */
const tables = (page: Page) =>
  page
    .locator(".desk")
    .evaluateAll((desks) =>
      desks.map((desk) => [...desk.querySelectorAll(".name b")].map((name) => name.textContent)),
    );

test("one press gives everyone exactly one seat", async ({ page, hasTouch }) => {
  await page.goto(address);
  await expect(waiting(page)).toHaveCount(24);
  const names = await waiting(page).allTextContents();

  await (hasTouch ? button(page).tap() : button(page).click());
  await expect(page.getByRole("status")).toHaveText("Alle 24 har fået en plads.");
  await expect(waiting(page)).toHaveCount(0);
  expect((await seated(page).allTextContents()).toSorted()).toEqual(names.toSorted());
});

test("a screen reader hears who sits at which table", async ({ page }) => {
  await page.goto(address);
  await button(page).click();
  await expect(seated(page)).toHaveCount(24);
  const first = page.getByRole("group", { name: "Bord 1", exact: true });
  expect(await first.locator(".name b").allTextContents()).toEqual((await tables(page))[0]);
});

test("pressing again and again gives new plans, and never loses anyone", async ({ page }) => {
  await page.goto(address);
  await button(page).click();
  await expect(seated(page)).toHaveCount(24);
  const before = await tables(page);

  await button(page).click();
  await expect.poll(() => tables(page)).not.toEqual(before);
  for (let i = 0; i < 5; i++) await button(page).click();
  await expect(seated(page)).toHaveCount(24);
  expect(new Set(await seated(page).allTextContents()).size).toBe(24);
});

test("the rules are followed on the screen, and nobody gets the same neighbour twice in a row", async ({
  page,
}) => {
  await page.goto(address);
  let before: string[] = [];
  for (let i = 0; i < 10; i++) {
    await button(page).click();
    await expect(seated(page)).toHaveCount(24);
    const together = (await tables(page)).map((names) => names.toSorted().join(" + "));
    expect(together).toContain("Yusuf + Åse");
    for (const apart of ["Noah + Oskar", "Emil + Noah", "Emma K + Emma S"]) {
      expect(together).not.toContain(apart);
    }
    // Only the two who must sit together may do so again.
    if (i > 0) expect(together.filter((pair) => before.includes(pair))).toEqual(["Yusuf + Åse"]);
    before = together;
  }
});

test("works with the keyboard alone, and the button stays where it is", async ({ page }) => {
  await page.goto(address);
  await page.keyboard.press("Tab");
  await expect(button(page)).toBeFocused();
  const before = await button(page).boundingBox();
  await page.keyboard.press("Enter");
  await expect(seated(page)).toHaveCount(24);
  await expect(button(page)).toBeFocused();
  expect(await button(page).boundingBox()).toEqual(before);
});

test("with an odd number, exactly one sits alone and is named", async ({ page }) => {
  await page.goto(`${address}?eksempel=ulige`);
  await button(page).click();
  await expect(seated(page)).toHaveCount(23);
  const alone = (await tables(page)).filter((names) => names.length === 1);
  expect(alone).toHaveLength(1);
  await expect(page.getByRole("status")).toHaveText(
    `Alle 23 har fået en plads. ${alone[0]?.[0]} sidder alene.`,
  );
});

test("too many students: says how many are missing a seat", async ({ page }) => {
  await page.goto(`${address}?eksempel=for-mange`);
  await button(page).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "3 elever mangler en plads. Der er 24 pladser til 27 elever",
  );
  await expect(seated(page)).toHaveCount(0);
});

test("rules that can't all be followed: says so and shows no plan", async ({ page }) => {
  await page.goto(`${address}?eksempel=umulig`);
  await button(page).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("ikke alle følges");
  await expect(seated(page)).toHaveCount(0);
});

test("names fit at their tables, and nothing scrolls sideways", async ({ page }) => {
  await page.goto(address);
  await button(page).click();
  await expect(seated(page)).toHaveCount(24);
  await page.evaluate(() => Promise.all(document.getAnimations().map(({ finished }) => finished)));
  const wrong = await seated(page).evaluateAll((all) =>
    all.flatMap((name) => {
      const text = name.getBoundingClientRect();
      const table = name.closest(".top")!.getBoundingClientRect();
      return text.left >= table.left && text.right <= table.right ? [] : [name.textContent];
    }),
  );
  expect(wrong).toEqual([]);

  // Names that glide past the edge used to leave the page too wide on a phone.
  const extra: number[] = [];
  for (let i = 0; i < 5; i++) {
    await button(page).click();
    await page.evaluate(() =>
      Promise.allSettled(document.getAnimations().map(({ finished }) => finished)),
    );
    extra.push(
      await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    );
  }
  expect(Math.max(...extra)).toBe(0);
});

test("every name glides from the list to its seat", async ({ page }) => {
  await page.goto(address);
  const glides = await page.evaluate(() => {
    document.querySelector<HTMLElement>(".bar button")!.click();
    return document
      .getAnimations()
      .filter((animation) => !(animation instanceof CSSTransition))
      .map(({ effect }) => effect!.getTiming().duration);
  });
  expect(glides).toEqual(Array(24).fill(520));
  // A name on its way past a button must not catch the press.
  await expect(seated(page).first()).toHaveCSS("pointer-events", "none");
});

test("pressing again in the middle of a glide turns the names from where they are", async ({
  page,
}) => {
  await page.goto(address);
  await button(page).click();
  await expect(seated(page)).toHaveCount(24);
  const moves = await page.evaluate(async () => {
    const room = document.querySelector(".walls")!;
    const where = () =>
      new Map(
        [...room.querySelectorAll(".name b")].map((name) => [
          name.textContent,
          name.getBoundingClientRect(),
        ]),
      );
    const again = document.querySelector<HTMLElement>(".bar button")!;
    again.click();
    await new Promise((resolve) => setTimeout(resolve, 120));
    const before = where();
    again.click();
    const after = where();
    return [...before].map(([name, a]) => {
      const b = after.get(name)!;
      return Math.hypot(a.x - b.x, a.y - b.y);
    });
  });
  expect(moves).toHaveLength(24);
  expect(Math.max(...moves)).toBeLessThan(1);
});

test.describe("for someone who has asked for less movement", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("the names appear in place instead of gliding", async ({ page }) => {
    await page.goto(address);
    await button(page).click();
    const moving = await page.evaluate(() =>
      document
        .getAnimations()
        .flatMap(({ effect }) => (effect as KeyframeEffect).getKeyframes())
        .filter((frame) => "transform" in frame && frame["transform"] !== "none"),
    );
    expect(moving).toEqual([]);
    await expect(seated(page)).toHaveCount(24);
  });
});

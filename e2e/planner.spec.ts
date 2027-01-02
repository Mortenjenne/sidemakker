import type { Locator } from "@playwright/test";
import { expect, isListening, test, type Page } from "./test";
import { classOfItsOwn } from "./made-up";

const button = (page: Page) => page.getByRole("button", { name: /Giv alle en plads|Bland igen/ });
const saving = "/teacher/api/save-plan";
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
  await page.goto(await classOfItsOwn("Eksempel"));
  await expect(waiting(page)).toHaveCount(24);
  const names = await waiting(page).allTextContents();

  await (hasTouch ? button(page).tap() : button(page).click());
  await expect(page.getByRole("status").first()).toHaveText("Alle 24 har fået en plads. Gemt.");
  await expect(waiting(page)).toHaveCount(0);
  expect((await seated(page).allTextContents()).toSorted()).toEqual(names.toSorted());
});

test("a screen reader hears who sits at which table", async ({ page }) => {
  await page.goto(await classOfItsOwn("Eksempel"));
  await button(page).click();
  await expect(seated(page)).toHaveCount(24);
  const first = page.getByRole("group", { name: "Bord 1", exact: true });
  expect(await first.locator(".name b").allTextContents()).toEqual((await tables(page))[0]);
});

test("pressing again and again gives new plans, and never loses anyone", async ({ page }) => {
  await page.goto(await classOfItsOwn("Eksempel"));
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
  await page.goto(await classOfItsOwn("Eksempel"));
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

test("works with the keyboard alone, and the button stays where it is", async ({
  page,
  hasTouch,
}) => {
  await page.goto(await classOfItsOwn("Eksempel"));
  await isListening(page);
  const tabTo = async (control: Locator) => {
    await page.keyboard.press("Tab");
    await expect(control).toBeFocused();
  };
  await tabTo(page.getByRole("button", { name: "Klasser", exact: true }));
  if (!hasTouch) await page.keyboard.press("Enter");
  await tabTo(page.getByRole("button", { name: "Log ud" }));
  if (!hasTouch) {
    const links = page.getByRole("navigation", { name: "Klasser" }).getByRole("link");
    for (const link of await links.all()) await tabTo(link);
    await tabTo(page.getByRole("link", { name: "Ny klasse" }));
  }
  await tabTo(page.getByRole("button", { name: "Mere om Copy" }));
  for (const name of ["Plan", "Elever", "Regler"])
    await tabTo(page.getByRole("link", { name, exact: true }));
  // All the names together are one stop.
  for (const name of ["Fortryd", "Alma"]) await tabTo(page.getByRole("button", { name }));
  await tabTo(button(page));
  const before = await button(page).boundingBox();
  await page.keyboard.press("Enter");
  await expect(seated(page)).toHaveCount(24);
  await expect(button(page)).toBeFocused();
  expect(await button(page).boundingBox()).toEqual(before);
});

test("with an odd number, exactly one sits alone and is named", async ({ page }) => {
  await page.goto(await classOfItsOwn("Ulige antal"));
  await button(page).click();
  await expect(seated(page)).toHaveCount(23);
  const alone = (await tables(page)).filter((names) => names.length === 1);
  expect(alone).toHaveLength(1);
  await expect(page.getByRole("status").first()).toHaveText(
    `Alle 23 har fået en plads. ${alone[0]?.[0]} sidder alene. Gemt.`,
  );
});

test("too many students: says how many are missing a seat", async ({ page }) => {
  await page.goto(await classOfItsOwn("For mange"));
  await button(page).click();
  await expect(page.locator('[data-sonner-toast]:not([data-removed="true"])')).toContainText(
    "3 elever mangler en plads. Der er 24 pladser til 27 elever",
  );
  await expect(seated(page)).toHaveCount(0);
});

test("rules that can't all be followed: says so and shows no plan", async ({ page }) => {
  await page.goto(await classOfItsOwn("Umulige regler"));
  await button(page).click();
  await expect(page.locator('[data-sonner-toast]:not([data-removed="true"])')).toContainText(
    "ikke alle følges",
  );
  await expect(seated(page)).toHaveCount(0);
});

test("names fit at their tables, and nothing scrolls sideways", async ({ page }) => {
  await page.goto(await classOfItsOwn("Eksempel"));
  await button(page).click();
  await expect(seated(page)).toHaveCount(24);
  // Settled, because a movement also ends when the page replaces what was moving.
  await page.evaluate(() =>
    Promise.allSettled(document.getAnimations().map(({ finished }) => finished)),
  );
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
  await page.goto(await classOfItsOwn("Eksempel"));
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
  await page.goto(await classOfItsOwn("Eksempel"));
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
    await page.goto(await classOfItsOwn("Eksempel"));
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

test("the plan is still there after a reload and on another device", async ({ page, browser }) => {
  const address = await classOfItsOwn("Eksempel");
  await page.goto(address);
  await button(page).click();
  await expect(page.getByRole("status").first()).toContainText("Gemt.");
  const plan = await tables(page);

  await page.reload();
  expect(await tables(page)).toEqual(plan);
  const other = await browser.newPage();
  await other.goto(address);
  expect(await tables(other)).toEqual(plan);
  await other.close();
});

test("of many quick presses, the plan on the screen is the one that is saved", async ({ page }) => {
  await page.goto(await classOfItsOwn("Eksempel"));
  for (let i = 0; i < 6; i++) await button(page).click();
  await expect(page.getByRole("status").first()).toContainText("Gemt.");
  const plan = await tables(page);
  await page.reload();
  expect(await tables(page)).toEqual(plan);
});

test("on a slow connection only the newest plan is sent, and I am told that it is saved", async ({
  page,
}) => {
  await page.goto(await classOfItsOwn("Eksempel"));
  let sent = 0;
  const answers = Promise.withResolvers<void>();
  await page.route(saving, async (route) => {
    sent++;
    await answers.promise;
    await route.continue();
  });
  for (let i = 0; i < 6; i++) await button(page).click();
  answers.resolve();
  await expect(page.getByRole("status").first()).toContainText("Gemt.");
  expect(sent).toBe(2);
  const plan = await tables(page);
  await page.reload();
  expect(await tables(page)).toEqual(plan);
});

test("when saving fails I am told, the plan stays, and I can try again", async ({ page }) => {
  await page.goto(await classOfItsOwn("Eksempel"));
  await page.route(saving, (route) => route.abort());
  await button(page).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Planen blev ikke gemt");
  await expect(seated(page)).toHaveCount(24);
  const plan = await tables(page);

  await page.unroute(saving);
  await page.getByRole("button", { name: "Gem igen" }).press("Enter");
  await expect(button(page)).toBeFocused();
  await expect(page.getByRole("status").first()).toContainText("Gemt.");
  expect(await tables(page)).toEqual(plan);
  await page.reload();
  expect(await tables(page)).toEqual(plan);
});

test("if no answer ever comes, I am told after ten seconds", async ({ page }) => {
  await page.clock.install();
  await page.goto(await classOfItsOwn("Eksempel"));
  await page.route(saving, () => {});
  await button(page).click();
  await page.clock.runFor(9_000);
  await expect(page.getByText("Planen blev ikke gemt")).toHaveCount(0);
  await page.clock.runFor(1_500);
  await expect(page.getByText("Planen blev ikke gemt")).toBeVisible();
});

test("after a request that never got an answer, trying again works at once", async ({ page }) => {
  await page.clock.install();
  await page.goto(await classOfItsOwn("Eksempel"));
  let sent = 0;
  // Only the first one hangs, like when the network is lost for a moment.
  await page.route(saving, (route) => (sent++ === 0 ? undefined : route.continue()));
  await button(page).click();
  await page.clock.runFor(10_500);
  await expect(page.getByText("Planen blev ikke gemt")).toBeVisible();
  await page.getByRole("button", { name: "Gem igen" }).click();
  await expect(page.getByRole("status").first()).toContainText("Gemt.");
  const plan = await tables(page);
  await page.reload();
  expect(await tables(page)).toEqual(plan);
});

test("the browser asks before closing only while something isn't saved", async ({ page }) => {
  /** What the browser would do if the page was closed now. */
  const asks = () =>
    page.evaluate(() => {
      const closing = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(closing);
      return closing.defaultPrevented;
    });
  await page.goto(await classOfItsOwn("Eksempel"));
  expect(await asks()).toBe(false);
  await page.route(saving, (route) => route.abort());
  await button(page).click();
  await expect(page.getByText("Planen blev ikke gemt")).toBeVisible();
  expect(await asks()).toBe(true);
  await page.unroute(saving);
  await page.getByRole("button", { name: "Gem igen" }).click();
  await expect(page.getByRole("status").first()).toContainText("Gemt.");
  expect(await asks()).toBe(false);
});

test("a class that doesn't exist gives the ordinary page for a wrong address", async ({ page }) => {
  for (const klasse of ["999999", "abc", "1&x=2", "99999999999999999999"]) {
    const response = await page.goto(`/teacher/classes/${klasse}`);
    expect(response?.status()).toBe(404);
  }
});

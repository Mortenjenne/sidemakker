import type { Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { again, button, open, plan, roomTop, saved, seat, swapped, undo, waiting } from "./seats";
import { expect, test } from "./test";

const padlocks = (page: Page) => page.locator("[data-seat] svg");
const isLocked = (page: Page, place: number) =>
  expect(seat(page, place)).toHaveAccessibleDescription("Låst");
const toast = (page: Page) => page.locator('[data-sonner-toast]:not([data-removed="true"])');
const dialog = (page: Page) => page.getByRole("dialog");

async function lock(page: Page, place: number) {
  await seat(page, place).click();
  await button(page, "Lås").click();
  await isLocked(page, place);
}

/** The page of a new class, with the students in the order they were given. */
async function smallClass(page: Page, students: string[]) {
  const answer = await page.request.post("/teacher/api/create-class", {
    data: { name: `Lind ${randomUUID().slice(0, 8)}`, students },
  });
  await page.goto(`/teacher/classes/${await answer.json()}`);
  await button(page, "Giv alle en plads").click();
  await saved(page);
}

async function newRule(page: Page, kind: "apart" | "together", names: string[]) {
  const pair = [];
  for (const name of names) {
    pair.push(await button(page, name).getAttribute("data-student"));
  }
  const classId = Number(page.url().split("/").pop());
  const answer = await page.request.post("/teacher/api/add-rule", {
    data: { classId, kind, pair },
  });
  expect(await answer.json()).toBe(true);
  await page.reload();
}

test("the locked ones never move when the rest are randomized, also after a reload", async ({
  page,
}) => {
  const before = await open(page);
  const stoodAt = await roomTop(page);
  await lock(page, 3);
  // Nobody is chosen now, so the next name that is pressed isn't swapped.
  await expect(page.locator("[data-chosen]")).toHaveCount(0);
  await expect(seat(page, 3)).toBeFocused();
  await lock(page, 20);
  expect(await plan(page)).toEqual(before);
  expect(await roomTop(page)).toEqual(stoodAt);
  for (let i = 0; i < 10; i++) {
    if (i === 5) {
      await saved(page);
      await page.reload();
      await expect(padlocks(page)).toHaveCount(2);
    }
    await again(page).click();
    const after = await plan(page);
    expect(after).not.toEqual(before);
    expect([after[3], after[20]]).toEqual([before[3], before[20]]);
  }
  await seat(page, 3).click();
  await button(page, "Lås op").click();
  await expect(padlocks(page)).toHaveCount(1);
  await saved(page);
  await page.reload();
  await expect(padlocks(page)).toHaveCount(1);
  await isLocked(page, 20);
});

test("the lock follows a swap, goes with the seat, and Fortryd brings it back", async ({
  page,
}) => {
  const before = await open(page);
  await lock(page, 2);
  await seat(page, 2).click();
  await seat(page, 9).click();
  expect(await plan(page)).toEqual(swapped(before, 2, 9));
  await expect(padlocks(page)).toHaveCount(1);
  await isLocked(page, 9);

  await seat(page, 9).click();
  await button(page, "Tag af pladsen").click();
  await expect(padlocks(page)).toHaveCount(0);
  await button(page, before[2]!).click();
  await expect(button(page, "Lås")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await undo(page).click();
  await isLocked(page, 9);
  await expect(waiting(page)).toHaveCount(0);
  await saved(page);
  await page.reload();
  await isLocked(page, 9);
});

test("when the locks are in the way I am told, and can unlock everyone", async ({ page }) => {
  await smallClass(page, ["Alma", "Bo", "Clara", "Dagny"]);
  const before = await plan(page);
  const first = before.findIndex((name) => name !== "");
  const couple = [before[first]!, before[first + 1]!];
  await lock(page, first);
  await lock(page, first + 1);
  await saved(page);
  await newRule(page, "apart", couple);

  await again(page).click();
  await expect(toast(page)).toContainText("ingen er blevet flyttet");
  expect(await plan(page)).toEqual(before);
  await button(page, "Se hvorfor").click();
  // Not before the teacher has asked: the class could guess the rule from it.
  await expect(dialog(page)).not.toContainText("låst");
  await button(page, "Vis reglerne").dblclick();
  await expect(dialog(page)).toContainText("så længe de 2 låste elever bliver siddende");
  await expect(dialog(page).getByRole("listitem")).toHaveCount(1);
  await button(page, "Lås alle op").dblclick();
  await expect(dialog(page)).toContainText("Nu kan reglerne følges");
  await expect(padlocks(page)).toHaveCount(0);
  await dialog(page).getByRole("button", { name: "Bland igen" }).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(page.getByText("Planen følger ikke alle reglerne.")).toHaveCount(0);
  await saved(page);
});

test("the locks are only blamed when the rules can be followed without them", async ({ page }) => {
  await smallClass(page, ["Alma", "Bo", "Clara", "Dagny"]);
  const before = await plan(page);
  const first = before.findIndex((name) => name !== "");
  const [one, mate] = [before[first]!, before[first + 1]!];
  const [other, last] = before.filter((name) => name && name !== one && name !== mate);
  await lock(page, first);
  await lock(page, first + 1);
  await saved(page);
  // One may sit with nobody, and that is wrong whoever is locked.
  for (const name of [mate, other!, last!]) await newRule(page, "apart", [one, name]);
  await again(page).click();
  await button(page, "Se hvorfor").click();
  await button(page, "Vis reglerne").click();
  const rules = dialog(page).getByRole("listitem");
  await expect(rules).toHaveCount(3);
  await expect(dialog(page)).not.toContainText("låst");
  await expect(button(page, "Lås alle op")).toHaveCount(0);

  await rules.filter({ hasText: other! }).getByRole("button").click();
  await expect(dialog(page)).toContainText("de 2 låste elever");
  await expect(rules).toHaveCount(1);
  await button(page, "Lås alle op").click();
  await expect(dialog(page)).toContainText("Nu kan reglerne følges");
});

test("when everyone is locked nothing happens, and I am told why", async ({ page }) => {
  await smallClass(page, ["Alma", "Bo"]);
  const before = await plan(page);
  const first = before.findIndex((name) => name !== "");
  await lock(page, first);
  await lock(page, first + 1);
  await again(page).click();
  await expect(toast(page)).toContainText("Alle er låst");
  expect(await plan(page)).toEqual(before);
});

test("a locked student who is removed and brought back is still locked", async ({ page }) => {
  const before = await open(page);
  await lock(page, 4);
  await saved(page);
  const address = page.url();
  await page.goto(`${address}/students`);
  await button(page, `Fjern ${before[4]}`).click();
  await button(page, "Fortryd").click();
  await expect(page.getByText(`${before[4]} er tilbage.`)).toBeVisible();
  await page.goto(address);
  expect(await plan(page)).toEqual(before);
  await isLocked(page, 4);
});

test("the students' page is the same whoever is locked, and locking doesn't make it old", async ({
  page,
}) => {
  await open(page);
  await button(page, "Udgiv").click();
  const link = page.getByRole("link", { name: "Se siden" });
  const address = (await link.getAttribute("href"))!;
  const html = async () => (await page.request.get(address)).text();
  const before = await html();
  await lock(page, 0);
  await lock(page, 7);
  await saved(page);
  await expect(link).toBeVisible();
  await page.reload();
  await expect(link).toBeVisible();

  // Published again with the locks: two are swapped and back again.
  for (let i = 0; i < 2; i++) {
    await seat(page, 0).click();
    await seat(page, 7).click();
    await button(page, "Udgiv igen").click();
    await expect(link).toBeVisible();
  }
  await expect(padlocks(page)).toHaveCount(2);
  expect(await html()).toBe(before);
  expect(before).not.toMatch(/låst|locked|padlock/i);
});

test("a lock that isn't saved is not called saved because the plan was published", async ({
  page,
}) => {
  await open(page);
  const { promise: pressed, resolve: goOn } = Promise.withResolvers<void>();
  await page.route("/teacher/api/publish-plan", async (route) => {
    await pressed;
    await route.continue();
  });
  await page.route("/teacher/api/save-plan", (route) => route.abort());
  await button(page, "Udgiv").click();
  await lock(page, 0);
  const failed = page.getByRole("main").getByRole("alert");
  await expect(failed).toContainText("Planen blev ikke gemt");
  goOn();
  await expect(page.getByRole("link", { name: "Se siden" })).toBeVisible();
  await expect(failed).toContainText("Planen blev ikke gemt");
});

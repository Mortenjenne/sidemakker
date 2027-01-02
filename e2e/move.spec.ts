import { randomUUID } from "node:crypto";
import { classOfItsOwn } from "./made-up";
import {
  again,
  button,
  open,
  plan,
  roomTop,
  saved,
  seat,
  settled,
  swapped,
  undo,
  waiting,
} from "./seats";
import { expect, isListening, test } from "./test";

test("a name and then a seat: two swap, and it is the same after a reload", async ({
  page,
  hasTouch,
}) => {
  const before = await open(page);
  const press = (place: number) => (hasTouch ? seat(page, place).tap() : seat(page, place).click());
  await press(3);
  await expect(seat(page, 3)).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".bar")).toContainText(before[3]!);
  await expect(again(page)).toHaveCount(0);
  await press(20);
  const after = swapped(before, 3, 20);
  expect(await plan(page)).toEqual(after);
  await expect(again(page)).toBeVisible();
  await saved(page);
  await page.reload();
  expect(await plan(page)).toEqual(after);
});

test("the same name again, Escape and Annuller all cancel", async ({ page }) => {
  const before = await open(page);
  for (const cancel of [
    () => seat(page, 4).click(),
    () => page.keyboard.press("Escape"),
    () => button(page, "Annuller").click(),
  ]) {
    await seat(page, 4).click();
    await expect(seat(page, 4)).toHaveAttribute("aria-pressed", "true");
    await cancel();
    await expect(again(page)).toBeVisible();
    await expect(page.locator("[data-chosen]")).toHaveCount(0);
  }
  expect(await plan(page)).toEqual(before);
  await expect(undo(page)).toHaveAttribute("aria-disabled", "true");
});

test("off the seat, and back again from the waiting list, where the other one waits", async ({
  page,
}) => {
  const before = await open(page);
  await seat(page, 0).click();
  await button(page, "Tag af pladsen").click();
  await expect(waiting(page)).toHaveText([before[0]!]);
  await expect(again(page)).toBeFocused();
  // Someone without a seat can't be published.
  await expect(button(page, "Udgiv")).toHaveCount(0);

  await button(page, before[0]!).click();
  await expect(button(page, "Tag af pladsen")).toHaveCount(0);
  await seat(page, 7).click();
  await expect(waiting(page)).toHaveText([before[7]!]);
  await button(page, before[7]!).click();
  await seat(page, 0).click();
  await expect(waiting(page)).toHaveCount(0);
  const after = swapped(before, 0, 7);
  expect(await plan(page)).toEqual(after);
  await saved(page);
  await page.reload();
  expect(await plan(page)).toEqual(after);
});

test("the keyboard alone can swap two, and arrows go between the seats", async ({ page }) => {
  const before = await open(page);
  await page.reload();
  await isListening(page);
  await seat(page, 0).focus();
  await page.keyboard.press("ArrowRight");
  await expect(seat(page, 2)).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(seat(page, 8)).toBeFocused();
  await page.keyboard.press("Space");
  await expect(seat(page, 8)).toBeFocused();
  expect(await plan(page)).toEqual(swapped(before, 2, 8));
  await expect(page.getByText(`${before[2]} og ${before[8]} har byttet plads.`)).toBeAttached();
  // All the seats are one stop, so the main button isn't far away.
  await expect(page.locator('[data-seat][tabindex="0"]')).toHaveCount(1);
});

test("a move and Bland igen can both be taken back, one step", async ({ page }) => {
  const first = await open(page);
  await seat(page, 0).click();
  await seat(page, 9).click();
  await undo(page).click();
  expect(await plan(page)).toEqual(first);
  await expect(undo(page)).toHaveAttribute("aria-disabled", "true");
  await undo(page).click({ force: true });
  expect(await plan(page)).toEqual(first);

  await again(page).click();
  expect(await plan(page)).not.toEqual(first);
  await page.keyboard.press("Control+z");
  expect(await plan(page)).toEqual(first);
  await saved(page);
  await page.reload();
  expect(await plan(page)).toEqual(first);
});

test("a move that breaks a rule is saved and can be published, and only the quiet line tells", async ({
  page,
}) => {
  const broken = page.getByText("Planen følger ikke alle reglerne.");
  const before = await open(page);
  await expect(broken).toHaveCount(0);
  const stoodAt = await roomTop(page);
  // Yusuf and Åse must share a table.
  await seat(page, before.indexOf("Yusuf")).click();
  const elsewhere = before.findIndex(
    (_, i) => Math.floor(i / 2) !== Math.floor(before.indexOf("Åse") / 2),
  );
  await seat(page, elsewhere).click();
  await expect(broken).toBeVisible();
  await expect(page.locator("[data-sonner-toast]")).toHaveCount(0);
  expect(await roomTop(page)).toEqual(stoodAt);
  await saved(page);
  const after = await plan(page);
  await button(page, "Udgiv").click();
  await expect(page.getByRole("link", { name: "Se siden" })).toBeVisible();
  await page.reload();
  expect(await plan(page)).toEqual(after);
  await expect(broken).toBeVisible();

  await again(page).click();
  await expect(broken).toHaveCount(0);
  await undo(page).click();
  await expect(broken).toBeVisible();
  await saved(page);
});

test("the room stays where it is while the last ones get their seats", async ({ page }) => {
  const before = await open(page);
  const stoodAt = await roomTop(page);
  await seat(page, 5).click();
  expect(await roomTop(page)).toEqual(stoodAt);
  await button(page, "Tag af pladsen").click();
  await expect(waiting(page)).toHaveCount(1);
  expect(await roomTop(page)).toEqual(stoodAt);
  await undo(page).click();
  expect(await plan(page)).toEqual(before);
  expect(await roomTop(page)).toEqual(stoodAt);
});

test("in a window that is older than a rule, a move is saved and Bland igen is not", async ({
  page,
}) => {
  const address = await classOfItsOwn("Eksempel");
  await page.goto(address);
  const ids = await page
    .locator("li [data-student]")
    .evaluateAll((all) => all.map((name) => (name as HTMLElement).dataset["student"]!));
  await button(page, "Giv alle en plads").click();
  await saved(page);
  await settled(page);
  const classId = Number(address.split("/").pop());
  const answer = (pair: string[]) =>
    page.request.post("/teacher/api/add-rule", { data: { classId, kind: "apart", pair } });
  // Everyone must sit apart from the first one now.
  for (const id of ids.slice(1)) await answer([ids[0]!, id]);
  await seat(page, 0).click();
  await seat(page, 3).click();
  await saved(page);
  await again(page).click();
  const failed = page.getByRole("main").getByRole("alert");
  await expect(failed).toContainText("genindlæs siden");
  // A move on top doesn't hide what chance did.
  await seat(page, 1).click();
  await seat(page, 6).click();
  await expect(failed).toContainText("genindlæs siden");
});

test("when saving a move fails I am told, and can try again", async ({ page }) => {
  const before = await open(page);
  await page.route("/teacher/api/save-plan", (route) => route.abort());
  await seat(page, 0).click();
  await seat(page, 5).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Planen blev ikke gemt");
  await page.unroute("/teacher/api/save-plan");
  await button(page, "Gem igen").click();
  await saved(page);
  await page.reload();
  expect(await plan(page)).toEqual(swapped(before, 0, 5));
});

test("with several alone, I am told how many", async ({ page }) => {
  const answer = await page.request.post("/teacher/api/create-class", {
    data: { name: `Birk ${randomUUID().slice(0, 8)}`, students: ["Alma", "Bo", "Clara", "Dagny"] },
  });
  await page.goto(`/teacher/classes/${await answer.json()}`);
  await button(page, "Giv alle en plads").click();
  const free = (await plan(page)).findIndex((name, i, all) => i % 2 === 0 && !name && !all[i + 1]);
  await seat(page, (await plan(page)).indexOf("Alma")).click();
  await seat(page, free).click();
  await expect(page.getByRole("status").first()).toContainText("2 elever sidder alene.");
});

test("after publishing, Fortryd says that the students see another plan", async ({ page }) => {
  await open(page);
  await button(page, "Udgiv").click();
  const seen = page.getByRole("link", { name: "Se siden" });
  await expect(seen).toBeVisible();
  await page.reload();
  await expect(seen).toBeVisible();
  await seat(page, 0).click();
  await seat(page, 5).click();
  await button(page, "Udgiv igen").click();
  await expect(seen).toBeVisible();
  await undo(page).click();
  await expect(button(page, "Udgiv igen")).toBeVisible();
  await expect(seen).toHaveCount(0);
});

test("the keyboard gives someone who waits a seat, and is never left nowhere", async ({ page }) => {
  const before = await open(page);
  await seat(page, 0).click();
  await button(page, "Tag af pladsen").press("Enter");
  await button(page, before[0]!).press("Enter");
  await button(page, "Annuller").focus();
  await page.keyboard.press("Escape");
  await expect(button(page, before[0]!)).toBeFocused();
  await page.keyboard.press("Enter");
  await seat(page, 0).press("Enter");
  expect(await plan(page)).toEqual(before);
});

test.describe("on the smallest phone", () => {
  test.use({ viewport: { width: 320, height: 568 } });

  test("the room stays where it is when a rule is broken", async ({ page }) => {
    const before = await open(page);
    const stoodAt = await roomTop(page);
    await seat(page, before.indexOf("Yusuf")).click();
    await seat(page, (before.indexOf("Åse") + 6) % 24).click();
    await expect(page.getByText("Planen følger ikke alle reglerne.")).toBeVisible();
    expect(await roomTop(page)).toEqual(stoodAt);
  });
});

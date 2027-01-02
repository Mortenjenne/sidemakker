import { classesInOwnRoom } from "./made-up";
import { again, button, plan, seat, swapped, undo } from "./seats";
import {
  arrange,
  arrow,
  done,
  expectSpots,
  movesSaved,
  seatEveryone,
  spots,
  table,
} from "./tables";
import { expect, test } from "./test";

test("a table that moves in one class moves in the other, with everyone at it", async ({
  page,
}) => {
  const { one, other } = await classesInOwnRoom();
  for (const address of [one, other]) {
    await seatEveryone(page, address);
    await button(page, "Udgiv").click();
    await expect(page.getByText("Eleverne kan se planen med koden")).toBeVisible();
  }
  const students = await plan(page);
  const newest = page.getByText("Eleverne kan se planen med koden");
  const older = page.getByText("Eleverne ser den gamle plan");

  await arrange(page);
  await expect(page.getByText("Gælder alle dine klasser i rummet.")).toBeVisible();
  // Nobody can be moved, seated or published here.
  await expect(page.locator("[data-seat]")).toHaveCount(0);
  await expect(again(page)).toBeHidden();
  await expect(page.getByRole("region", { name: "Udgiv" })).toBeHidden();
  await table(page, 1).click();
  const isSaved = movesSaved(page);
  await arrow(page, "Væk fra tavlen").click();
  await isSaved;
  const moved = await spots(page);
  await done(page);
  await expect(older).toBeVisible();
  expect(await plan(page)).toEqual(students);

  await page.goto(one);
  await expect(older).toBeVisible();
  await arrange(page);
  expectSpots(await spots(page), moved);
  await page.goto(`${one}/students`);
  await expect(page.getByText("Eleverne ser stadig den gamle plan.")).toBeVisible();

  // Moved back from here, both are as the students see them.
  await page.goto(other);
  await arrange(page);
  await table(page, 1).click();
  const isBack = movesSaved(page);
  await arrow(page, "Mod tavlen").click();
  await isBack;
  await page.reload();
  await expect(newest).toBeVisible();
  await page.goto(one);
  await expect(newest).toBeVisible();
});

test("Fortryd takes back the last change, whether it was a table or a student", async ({
  page,
}) => {
  await seatEveryone(page, (await classesInOwnRoom()).one);
  const before = await plan(page);
  await seat(page, 0).click();
  await seat(page, 5).click();
  await arrange(page);
  // The student isn't on the screen, so that can't be taken back from here.
  await expect(undo(page)).toHaveAttribute("aria-disabled", "true");
  const tables = await spots(page);
  await table(page, 1).click();
  await arrow(page, "Til højre").click();
  await done(page);
  await undo(page).click();
  await expect(undo(page)).toHaveAttribute("aria-disabled", "true");
  expect(await plan(page)).toEqual(swapped(before, 0, 5));
  await arrange(page);
  expectSpots(await spots(page), tables);

  await table(page, 1).click();
  await arrow(page, "Til højre").click();
  const moved = await spots(page);
  await done(page);
  await seat(page, 0).click();
  await seat(page, 5).click();
  await undo(page).click();
  expect(await plan(page)).toEqual(swapped(before, 0, 5));
  await arrange(page);
  expectSpots(await spots(page), moved);
});

test("when another window has taken the spot, the table goes back and the page says why", async ({
  page,
}) => {
  const { one, other } = await classesInOwnRoom();
  const second = await page.context().newPage();
  for (const [window, address] of [
    [page, one],
    [second, other],
  ] as const) {
    await window.goto(address);
    await arrange(window);
  }
  // Table 2 goes left until it touches table 1, and the first window doesn't know.
  await table(second, 2).click();
  for (let i = 0; i < 15; i++) await second.keyboard.press("ArrowLeft");
  await expect(second.getByRole("status").filter({ hasText: "Gemt." })).toBeVisible();
  const there = await spots(second);

  await table(page, 1).click();
  await arrow(page, "Til højre").click();
  await expect(page.getByText("Bordene er flyttet i et andet vindue.")).toBeVisible();
  await expect.poll(async () => (await spots(page))[1]!.x).toBeLessThan(290);
  expectSpots(await spots(page), there);
  await second.close();
});

test("a move that couldn't be saved stays on the screen, and is saved before publishing", async ({
  page,
}) => {
  await seatEveryone(page, (await classesInOwnRoom()).one);
  await arrange(page);
  await page.route("**/move-table", (route) => route.abort());
  await table(page, 1).click();
  await arrow(page, "Til højre").click();
  await expect(page.getByText("Bordene blev ikke gemt.")).toBeVisible();
  const moved = await spots(page);
  await done(page);
  await expect(page.getByText("Bordene blev ikke gemt.")).toBeVisible();
  await button(page, "Udgiv").click();
  await expect(page.getByText("Kunne ikke udgive planen")).toBeVisible();

  await page.unroute("**/move-table");
  await button(page, "Udgiv").click();
  await expect(page.getByText("Eleverne kan se planen med koden")).toBeVisible();
  await expect(page.getByText("Bordene blev ikke gemt.")).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("Eleverne kan se planen med koden")).toBeVisible();
  await arrange(page);
  expectSpots(await spots(page), moved);
});

test("a move that is refused on the way to publishing stops it, so the teacher sees the room first", async ({
  page,
}) => {
  const { one, other } = await classesInOwnRoom();
  await seatEveryone(page, one);
  await arrange(page);
  await page.route("**/move-table", (route) => route.abort());
  await table(page, 1).click();
  await arrow(page, "Til højre").click();
  await expect(page.getByText("Bordene blev ikke gemt.")).toBeVisible();
  await done(page);

  const second = await page.context().newPage();
  await second.goto(other);
  await arrange(second);
  await table(second, 2).click();
  for (let i = 0; i < 15; i++) await second.keyboard.press("ArrowLeft");
  await expect(second.getByRole("status").filter({ hasText: "Gemt." })).toBeVisible();
  await second.close();

  await page.unroute("**/move-table");
  let published = 0;
  page.on("request", (request) => void (request.url().endsWith("/publish-plan") && published++));
  await button(page, "Udgiv").click();
  await expect(page.getByText("Bordene blev ikke gemt.")).toHaveCount(0);
  await expect(button(page, "Udgiv")).toBeEnabled();
  expect(published).toBe(0);
  await button(page, "Udgiv").click();
  await expect(page.getByText("Eleverne kan se planen med koden")).toBeVisible();
});

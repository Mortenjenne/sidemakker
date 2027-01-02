import { classesInOwnRoom } from "./made-up";
import { again, button, fingers, middle, plan, saved, seat, settled, swapped, undo } from "./seats";
import { expect, isListening, test, type Page } from "./test";

const table = (page: Page, number: number) => page.locator(`[data-table="${number}"]`);
const arrow = (page: Page, name: string) => button(page, name);
const arrange = (page: Page) => button(page, "Ret bordene").click();
const done = (page: Page) => button(page, "Færdig").click();

/** Where the tables are, in whole centimetres, read from the drawing and not from the app's memory. */
async function spots(page: Page) {
  await settled(page);
  return page.locator("[data-table]").evaluateAll((tables) =>
    tables.map((each) => {
      const walls = each.closest<HTMLElement>(".walls")!;
      const { left, top } = walls.getBoundingClientRect();
      const box = each.getBoundingClientRect();
      const scale = 800 / walls.clientWidth;
      return {
        x: Math.round((box.left + box.width / 2 - left - walls.clientLeft) * scale),
        y: Math.round((box.top + box.height / 2 - top - walls.clientTop) * scale),
      };
    }),
  );
}
type Spots = Awaited<ReturnType<typeof spots>>;

/** The drawing is measured in pixels, so a centimetre or two may be lost on the way. */
function expectSpots(found: Spots, wanted: Spots) {
  expect(found).toHaveLength(wanted.length);
  found.forEach(({ x, y }, i) => {
    expect(Math.abs(x - wanted[i]!.x), `table ${i + 1}, x`).toBeLessThanOrEqual(2);
    expect(Math.abs(y - wanted[i]!.y), `table ${i + 1}, y`).toBeLessThanOrEqual(2);
  });
}

function expectNoOverlap(found: Spots) {
  for (const [i, one] of found.entries()) {
    expect(one.x).toBeGreaterThanOrEqual(58);
    expect(one.x).toBeLessThanOrEqual(742);
    expect(one.y).toBeGreaterThanOrEqual(50);
    expect(one.y).toBeLessThanOrEqual(750);
    for (const other of found.slice(i + 1)) {
      const isApart = Math.abs(one.x - other.x) >= 117 || Math.abs(one.y - other.y) >= 102;
      expect(isApart, JSON.stringify([one, other])).toBe(true);
    }
  }
}

const movesSaved = (page: Page) =>
  page.waitForResponse((answer) => answer.url().endsWith("/move-table") && answer.ok());

async function seatEveryone(page: Page, address: string) {
  await page.goto(address);
  await button(page, "Giv alle en plads").click();
  await saved(page);
}

test.describe("with a mouse", () => {
  test.skip(({ hasTouch }) => hasTouch);

  test("a table that is dropped on another, or outside, lands on the nearest free spot", async ({
    page,
  }) => {
    await page.goto((await classesInOwnRoom()).one);
    await arrange(page);
    const before = await spots(page);
    const drag = async (from: { x: number; y: number }, to: { x: number; y: number }) => {
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(to.x, to.y, { steps: 6 });
      await page.mouse.up();
    };
    let isSaved = movesSaved(page);
    await drag(await middle(table(page, 1)), await middle(table(page, 5)));
    await isSaved;
    const onTable = await spots(page);
    expectNoOverlap(onTable);
    expectSpots(onTable.slice(1), before.slice(1));
    // Right against the other table, and in line with it.
    const aside = [onTable[0]!.x - before[4]!.x, onTable[0]!.y - before[4]!.y].map(Math.abs);
    const isTogether = (wide: number, deep: number) =>
      Math.abs(aside[0]! - wide) <= 2 && Math.abs(aside[1]! - deep) <= 2;
    expect(isTogether(120, 0) || isTogether(0, 105), String(aside)).toBe(true);

    const walls = (await page.locator(".walls").boundingBox())!;
    isSaved = movesSaved(page);
    await drag(await middle(table(page, 1)), { x: walls.x - 30, y: walls.y + 5 });
    await isSaved;
    const outside = await spots(page);
    expectNoOverlap(outside);
    expect(outside[0]!.x).toBeLessThan(70);

    // Interrupted, it goes back.
    const from = await middle(table(page, 12));
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x - 90, from.y - 20, { steps: 4 });
    await page.keyboard.press("Escape");
    await page.mouse.up();
    expectSpots(await spots(page), outside);

    await page.reload();
    await arrange(page);
    expectSpots(await spots(page), outside);
  });
});

test.describe("with a finger", () => {
  test.skip(({ hasTouch }) => !hasTouch);

  test("a table that is held follows the finger, and a second finger puts it back", async ({
    page,
  }) => {
    await page.goto((await classesInOwnRoom()).one);
    await arrange(page);
    const before = await spots(page);
    const finger = await fingers(page);
    const from = await middle(table(page, 5));
    const to = { x: from.x - 50, y: from.y + 38 };
    const lifted = page.locator("[data-lifted]");
    await finger.down(from);
    await expect(lifted).toHaveText("5");
    await finger.move(from, to);
    await finger.down(to, { x: 30, y: 200 });
    await expect(lifted).toHaveCount(0);
    await finger.up();
    expectSpots(await spots(page), before);

    await finger.down(from);
    await expect(lifted).toHaveText("5");
    await finger.move(from, to);
    const isSaved = movesSaved(page);
    await finger.up();
    await isSaved;
    const after = await spots(page);
    expectNoOverlap(after);
    expect(after[4]!.x).toBeLessThan(before[4]!.x - 80);
    expect(after[4]!.y).toBeGreaterThan(before[4]!.y + 50);
    expectSpots(after.toSpliced(4, 1), before.toSpliced(4, 1));
  });
});

test("a table is moved with the arrows alone, and it stops at the wall", async ({ page }) => {
  await page.goto((await classesInOwnRoom()).one);
  await arrange(page);
  const before = await spots(page);
  const press = async () =>
    page.viewportSize()!.width < 500 ? table(page, 1).tap() : table(page, 1).click();
  await press();
  await expect(table(page, 1)).toHaveAttribute("aria-pressed", "true");

  const isSaved = movesSaved(page);
  await arrow(page, "Til højre").click();
  await isSaved;
  expectSpots(await spots(page), before.with(0, { x: before[0]!.x + 10, y: before[0]!.y }));

  // Held down, it goes on until the wall. All of that is one move to take back.
  const at = await middle(arrow(page, "Til venstre"));
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await expect.poll(async () => (await spots(page))[0]!.x).toBeLessThanOrEqual(61);
  await page.mouse.up();
  const atWall = await spots(page);
  expectSpots(atWall, before.with(0, { x: 60, y: before[0]!.y }));
  await arrow(page, "Til venstre").click();
  expectSpots(await spots(page), atWall);
  await undo(page).click();
  expectSpots(await spots(page), before.with(0, { x: before[0]!.x + 10, y: before[0]!.y }));
  await expect(undo(page)).toHaveAttribute("aria-disabled", "true");
});

test("with the keyboard: the arrows find a table, and then they move it", async ({ page }) => {
  await page.goto((await classesInOwnRoom()).one);
  await isListening(page);
  await button(page, "Ret bordene").focus();
  await page.keyboard.press("Enter");
  await expect(button(page, "Færdig")).toBeFocused();
  const before = await spots(page);
  await table(page, 1).focus();
  await page.keyboard.press("ArrowRight");
  await expect(table(page, 2)).toBeFocused();
  expectSpots(await spots(page), before);

  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowRight");
  const moved = before.with(1, { x: before[1]!.x + 10, y: before[1]!.y + 10 });
  expectSpots(await spots(page), moved);
  await page.keyboard.press("Control+z");
  expectSpots(await spots(page), before.with(1, { x: before[1]!.x, y: before[1]!.y + 10 }));

  await page.keyboard.press("Escape");
  await expect(table(page, 2)).toHaveAttribute("aria-pressed", "false");
  await page.keyboard.press("ArrowRight");
  await expect(table(page, 3)).toBeFocused();
  await button(page, "Færdig").focus();
  await page.keyboard.press("Enter");
  await expect(button(page, "Ret bordene")).toBeFocused();
});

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

import { classesInOwnRoom } from "./made-up";
import { button, fingers, middle, undo } from "./seats";
import { arrange, arrow, expectNoOverlap, expectSpots, movesSaved, spots, table } from "./tables";
import { expect, isListening, test } from "./test";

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
    await expect(lifted).toHaveAttribute("data-table", "5");
    await finger.move(from, to);
    await finger.down(to, { x: 30, y: 200 });
    await expect(lifted).toHaveCount(0);
    await finger.up();
    expectSpots(await spots(page), before);

    await finger.down(from);
    await expect(lifted).toHaveAttribute("data-table", "5");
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

test("holding an arrow ends when the table is no longer chosen, and with Enter it is one move too", async ({
  page,
}) => {
  await page.goto((await classesInOwnRoom()).one);
  await arrange(page);
  const before = await spots(page);
  await table(page, 1).click();
  const right = arrow(page, "Til højre");
  const at = await middle(right);
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await expect.poll(async () => (await spots(page))[0]!.x).toBeGreaterThan(before[0]!.x + 15);
  await page.keyboard.press("Escape");
  const stopped = await spots(page);
  await page.waitForTimeout(300);
  expectSpots(await spots(page), stopped);
  await page.mouse.up();

  await table(page, 1).click();
  await right.focus();
  // Without letting go in between, the browser says that the key is repeated.
  for (let i = 0; i < 4; i++) await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  expectSpots(await spots(page), stopped.with(0, { x: stopped[0]!.x + 40, y: stopped[0]!.y }));
  await undo(page).click();
  expectSpots(await spots(page), stopped);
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

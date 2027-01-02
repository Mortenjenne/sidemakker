import type { Standing } from "../src/room/room";
import { classesInOwnRoom, classWithTables, withLongNames } from "./made-up";
import { button, middle, settled, undo } from "./seats";
import { arrange, done, expectSpots, movesSaved, seatEveryone, spots, table } from "./tables";
import { expect, test, type Page } from "./test";

const turn = (page: Page) => button(page, "Drej");

/** How each table is turned, as the browser draws it. */
const angles = async (page: Page) => {
  await settled(page);
  return page
    .locator("[data-table]")
    .evaluateAll((all) => all.map((each) => parseFloat(getComputedStyle(each).rotate) || 0));
};

const HORSESHOE: Standing[] = [
  { x: 280, y: 640 },
  { x: 400, y: 640 },
  { x: 520, y: 640 },
  { x: 227.5, y: 527.5, angle: 90 },
  { x: 227.5, y: 407.5, angle: 90 },
  { x: 227.5, y: 287.5, angle: 90 },
  { x: 572.5, y: 527.5, angle: 270 },
  { x: 572.5, y: 407.5, angle: 270 },
  { x: 572.5, y: 287.5, angle: 270 },
  { x: 60, y: 60 },
  { x: 400, y: 60 },
  { x: 740, y: 60 },
];
/** Two and two with their fronts together, so the names have the least space there is. */
const GROUPS: Standing[] = [180, 400, 620].flatMap((y, row) =>
  (row === 1 ? [180, 620] : [200, 600]).flatMap((x) => [
    { x: x - 52.5, y, angle: 90 },
    { x: x + 52.5, y, angle: 270 },
  ]),
);
const EVERY_WAY: Standing[] = [0, 45, 90, 135, 180, 225, 270, 315, 45, 45, 90, 135].map(
  (angle, i) => ({ x: 130 + (i % 4) * 180, y: 130 + Math.floor(i / 4) * 260, angle }),
);

/** The names as they are drawn, how large they are, and whether any two of them touch. */
const names = (page: Page) =>
  page.locator(".name b").evaluateAll((all) => {
    const boxes = all.map((name) => ({
      text: name.textContent,
      size: parseFloat(getComputedStyle(name).fontSize),
      box: name.getBoundingClientRect(),
    }));
    const touching = boxes.flatMap((one, i) =>
      boxes
        .slice(i + 1)
        .filter(
          ({ box }) =>
            one.box.left < box.right &&
            box.left < one.box.right &&
            // A line is a little higher than its letters.
            one.box.top + 2 < box.bottom &&
            box.top + 2 < one.box.bottom,
        )
        .map((other) => `${one.text} and ${other.text}`),
    );
    // Two lines at the most. One that is turned with its table would be higher.
    const slanted = boxes
      .filter(({ box, size }) => box.height > size * 2.3)
      .map(({ text }) => text);
    // On a turned table each is over the middle of its own half.
    const offCentre = all.flatMap((name) => {
      const half = name.closest(".aside .name")?.getBoundingClientRect();
      const box = name.getBoundingClientRect();
      const isOff =
        half &&
        Math.hypot(
          box.left + box.width / 2 - half.left - half.width / 2,
          box.top + box.height / 2 - half.top - half.height / 2,
        ) > 1;
      return isOff ? [name.textContent] : [];
    });
    return {
      offCentre,
      count: all.length,
      smallest: Math.min(...boxes.map(({ size }) => size)),
      touching,
      slanted,
    };
  });

test("a table in a corner turns all the way around, and comes back to where it stood", async ({
  page,
}) => {
  await page.goto((await classesInOwnRoom()).one);
  await arrange(page);
  await expect(turn(page)).toHaveAttribute("aria-disabled", "true");
  await table(page, 1).click();
  for (const name of ["Til venstre", "Mod tavlen"])
    for (let i = 0; i < 10; i++) await button(page, name).click();
  const before = await spots(page);
  expectSpots(before, before.with(0, { x: 60, y: 53 }));

  const isSaved = movesSaved(page);
  await turn(page).click();
  await isSaved;
  expect(await angles(page)).toEqual([45, ...Array<number>(11).fill(0)]);
  expectSpots(await spots(page), before.with(0, { x: 80, y: 80 }));
  await expect(page.getByText("Bord 1 er drejet. Det er rykket, så der er plads.")).toBeAttached();
  await turn(page).click();
  expect((await angles(page))[0]).toBe(90);
  await undo(page).click();
  expect((await angles(page))[0]).toBe(45);
  // It goes on from there, quicker than it is drawn.
  for (let i = 0; i < 7; i++) await turn(page).click();
  expect((await angles(page))[0]).toBe(0);
  expectSpots(await spots(page), before);

  await turn(page).click();
  await expect(page.getByRole("status").filter({ hasText: "Gemt." })).toBeVisible();
  await page.reload();
  await arrange(page);
  expect((await angles(page))[0]).toBe(45);
});

test("turns and moves that couldn't be saved are all saved afterwards", async ({ page }) => {
  await page.goto((await classesInOwnRoom()).one);
  await arrange(page);
  await page.route("**/move-table", (route) => route.abort());
  await table(page, 1).click();
  await turn(page).click();
  await expect(page.getByText("Bordene blev ikke gemt.")).toBeVisible();
  await turn(page).click();
  // A move says nothing about the angle, and must not make the turn before it disappear.
  await button(page, "Til højre").click();
  const moved = await spots(page);
  await page.unroute("**/move-table");
  await button(page, "Gem igen").click();
  await expect(page.getByRole("status").filter({ hasText: "Gemt." })).toBeVisible();
  await page.reload();
  await arrange(page);
  expect((await angles(page))[0]).toBe(90);
  expectSpots(await spots(page), moved);
});

test("on a phone that is held sideways, the names have the same space", async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 360 });
  const address = await classWithTables("Sideways", GROUPS);
  await withLongNames(address);
  await seatEveryone(page, address);
  await settled(page);
  expect((await names(page)).smallest).toBeGreaterThan(9.5);
});

test("a turned table clicks into place at the end of another, flush with its edge", async ({
  page,
  hasTouch,
}) => {
  test.skip(hasTouch);
  await page.goto(
    await classWithTables("Corner", [
      { x: 300, y: 500 },
      { x: 600, y: 200, angle: 90 },
    ]),
  );
  await arrange(page);
  const from = await middle(table(page, 2));
  const scale = await page.locator(".walls").evaluate((walls) => walls.clientWidth / 800);
  const at = (x: number, y: number) =>
    [from.x + (x - 600) * scale, from.y + (y - 200) * scale] as const;
  // It is held from where the mouse is when the drag begins, so that is a short way.
  await page.mouse.move(from.x + 6, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x, from.y, { steps: 3 });
  await page.mouse.move(...at(242, 381), { steps: 8 });
  await expect(table(page, 2)).toHaveAttribute("data-snapped");
  await expect(page.locator("[data-together]")).toHaveCount(2);
  const isSaved = movesSaved(page);
  await page.mouse.up();
  await isSaved;
  expectSpots(await spots(page), [
    { x: 300, y: 500 },
    { x: 248, y: 388 },
  ]);
});

for (const [shape, tables] of Object.entries({ HORSESHOE, GROUPS, EVERY_WAY })) {
  test(`every name can be read, also for the students: ${shape}`, async ({ page }, testInfo) => {
    const shoot = async (name: string) =>
      page.screenshot({ fullPage: true, path: testInfo.outputPath(`${name}.png`) });
    const address = await classWithTables(shape, tables);
    await withLongNames(address);
    await seatEveryone(page, address);
    await settled(page);
    const isRight = { count: 24, touching: [], slanted: [], offCentre: [] };
    const planned = await names(page);
    expect(planned).toMatchObject(isRight);
    // On a computer the whole room is on the screen, however the tables stand.
    const isPhone = page.viewportSize()!.width < 500;
    if (!isPhone) {
      const cutOff = await page
        .locator(".sideways")
        .evaluate((room) => room.scrollWidth - room.clientWidth);
      expect(cutOff).toBeLessThanOrEqual(1);
    }
    // There the longest names in groups of four get small, rather than the room too large.
    const least = isPhone ? 9.5 : 6.5;
    expect(planned.smallest).toBeGreaterThan(least);
    await shoot("planner");
    await arrange(page);
    await shoot("tables");
    await done(page);

    await button(page, "Udgiv").click();
    const link = page.getByRole("link", { name: "Se siden" });
    await page.goto((await link.getAttribute("href"))!);
    const seen = await names(page);
    expect(seen).toMatchObject(isRight);
    expect(seen.smallest).toBeGreaterThan(least);
    const turned = await page
      .locator(".desk")
      .evaluateAll((all) => all.map((each) => parseFloat(getComputedStyle(each).rotate) || 0));
    expect(turned).toEqual(tables.map(({ angle = 0 }) => angle));
    await shoot("students");
  });
}

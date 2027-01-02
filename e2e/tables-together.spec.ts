import { classesInOwnRoom } from "./made-up";
import { button, middle } from "./seats";
import { arrange, arrow, movesSaved, seatEveryone, spots, table } from "./tables";
import { expect, test, type Page } from "./test";

const together = (page: Page) => page.locator("[data-together]");

/** It is held from where the mouse is when the drag begins, so that is a short way. */
async function grab(page: Page, { x, y }: { x: number; y: number }) {
  await page.mouse.move(x + 6, y);
  await page.mouse.down();
  await page.mouse.move(x, y, { steps: 3 });
}

test("a table that is dragged near another is pulled into place, and a little space stays", async ({
  page,
  hasTouch,
}) => {
  test.skip(hasTouch);
  await page.goto((await classesInOwnRoom()).one);
  await arrange(page);
  await expect(together(page)).toHaveCount(0);
  const [one, other] = [await middle(table(page, 1)), await middle(table(page, 5))];
  const wide = (await table(page, 5).boundingBox())!.width;
  const beside = other.x - wide;

  await grab(page, one);
  // Near enough to the left of it, and a little too high.
  await page.mouse.move(beside - wide * 0.05, other.y - wide * 0.08, { steps: 8 });
  await expect(table(page, 1)).toHaveAttribute("data-snapped");
  await expect(together(page)).toHaveCount(2);
  const isInPlace = async () => {
    const at = await middle(table(page, 1));
    return Math.hypot(at.x - beside, at.y - other.y);
  };
  await expect.poll(isInPlace).toBeLessThan(2);

  // Pulled away it lets go, and follows the pointer again.
  await page.mouse.move(beside, other.y - wide * 0.8, { steps: 4 });
  await expect(table(page, 1)).not.toHaveAttribute("data-snapped");
  await expect(together(page)).toHaveCount(0);
  await expect.poll(isInPlace).toBeGreaterThan(wide * 0.55);

  // Between two tables, with 12 cm to each. That stays. It only comes in line, and lines show it.
  await page.mouse.move(beside - wide * 0.104, other.y - wide * 0.06, { steps: 4 });
  await expect(page.locator("[data-line]")).toHaveCount(2);
  await expect(table(page, 1)).not.toHaveAttribute("data-snapped");
  let isSaved = movesSaved(page);
  await page.mouse.up();
  await isSaved;
  const [moved, still] = [(await spots(page))[0]!, (await spots(page))[4]!];
  expect(Math.abs(still.x - moved.x - 132)).toBeLessThanOrEqual(2);
  expect(Math.abs(still.y - moved.y)).toBeLessThanOrEqual(1);
  await expect(page.locator("[data-line]")).toHaveCount(0);

  const again = await middle(table(page, 1));
  await grab(page, again);
  await page.mouse.move(beside - wide * 0.05, other.y, { steps: 4 });
  isSaved = movesSaved(page);
  await page.mouse.up();
  await isSaved;
  // It is still chosen, so it is still seen what it stands together with.
  await expect(together(page)).toHaveCount(2);
  await expect(page.getByText("Bord 1 er flyttet. Det står sammen med bord 5.")).toBeAttached();
  await arrow(page, "Til venstre").click();
  await expect(together(page)).toHaveCount(0);
});

test("the names are at the tables while they are moved, and by the arrows for the chosen one", async ({
  page,
}) => {
  await seatEveryone(page, (await classesInOwnRoom()).one);
  const names = await page
    .getByRole("group", { name: "Bord 5", exact: true })
    .locator(".name b")
    .allTextContents();
  expect(names).toHaveLength(2);
  await arrange(page);
  const five = button(page, `Bord 5, ${names.join(" og ")}`);
  await five.click();
  await expect(page.getByText(names.join(" og "), { exact: true })).toBeVisible();
  // On a phone the tables are too small for names that can be read.
  const isPhone = page.viewportSize()!.width < 500;
  for (const name of names) await expect(five.getByText(name)).toBeVisible({ visible: !isPhone });
  for (const name of await page.locator("[data-table] b:visible").all()) {
    const isInside = await name.evaluate((each) => {
      const [text, top] = [each, each.parentElement!.parentElement!].map((one) =>
        one.getBoundingClientRect(),
      );
      return text!.left >= top!.left && text!.right <= top!.right;
    });
    expect(isInside, (await name.textContent())!).toBe(true);
  }
});

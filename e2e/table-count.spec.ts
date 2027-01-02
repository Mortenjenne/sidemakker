import { classesInOwnRoom, withLongNames } from "./made-up";
import { button, plan, saved, undo } from "./seats";
import { arrange, arrow, done, seatEveryone, table } from "./tables";
import { expect, test } from "./test";

test("add two tables to seat 27 students, undo an addition, and return to 12 tables", async ({
  page,
}) => {
  const { one } = await classesInOwnRoom(["Hans", "Hugo", "Iben"]);
  await page.goto(one);
  await button(page, "Giv alle en plads").click();
  await expect(
    page.getByText("Du kan tilføje et bord under »Ret bordene«.", { exact: false }),
  ).toBeVisible();
  await arrange(page);
  await button(page, "Nyt bord").click();
  await expect(table(page, 13)).toHaveAttribute("aria-pressed", "true");
  await button(page, "Nyt bord").click();
  await expect(table(page, 14)).toHaveAttribute("aria-pressed", "true");
  await undo(page).click();
  await expect(table(page, 14)).toHaveCount(0);
  await button(page, "Nyt bord").click();
  await expect(table(page, 14)).toHaveAttribute("aria-pressed", "true");
  await done(page);
  await button(page, "Giv alle en plads").click();
  await saved(page);
  expect((await plan(page)).filter(Boolean)).toHaveLength(27);
  await arrange(page);
  for (const n of [14, 13]) {
    await table(page, n).click();
    await button(page, "Fjern").click();
    const dialog = page.getByRole("alertdialog", { name: `Fjern bord ${n}?` });
    await expect(dialog.getByText(/Mister deres plads: [12] i Linde/)).toBeVisible();
    await dialog.getByRole("button", { name: "Fjern" }).click();
    await expect(dialog).toBeHidden();
    await expect(table(page, n)).toHaveCount(0);
  }
  await expect(undo(page)).toHaveAttribute("aria-disabled", "true");
  await done(page);
  await expect(page.locator("[data-seat]")).toHaveCount(24);
});

test("the buttons stay where they are when a change is saved, also with long names", async ({
  page,
}) => {
  const { one } = await classesInOwnRoom();
  await withLongNames(one);
  // The narrowest panel on each: a small phone and a small computer.
  const isPhone = page.viewportSize()!.width < 500;
  await page.setViewportSize(isPhone ? { width: 320, height: 667 } : { width: 1024, height: 768 });
  await seatEveryone(page, one);
  await arrange(page);
  await table(page, 1).click();
  const turn = button(page, "Drej");
  const before = (await turn.boundingBox())!;
  await turn.click();
  await expect(page.getByText("Gemt.", { exact: true }).filter({ visible: true })).toBeVisible();
  const after = (await turn.boundingBox())!;
  expect(Math.abs(after.y - before.y)).toBeLessThanOrEqual(1);
  const right = (await arrow(page, "Til højre").boundingBox())!;
  const isApart = right.x + right.width <= after.x || right.y + right.height <= after.y;
  expect(isApart).toBe(true);
});

test("removing a table names each affected class and keeps the published copy until publishing again", async ({
  page,
}) => {
  const { one, other } = await classesInOwnRoom();
  const second = await page.context().newPage();
  await seatEveryone(page, one);
  const original = await plan(page);
  await seatEveryone(second, other);
  // Chrome slows a page that is behind another.
  await page.bringToFront();
  await button(page, "Udgiv").click();
  await expect(page.getByText("Eleverne kan se planen med koden")).toBeVisible();
  const publicAddress = (await page.getByRole("link", { name: "Se siden" }).getAttribute("href"))!;
  const before = await plan(second);
  await arrange(page);
  await table(page, 2).click();
  await button(page, "Fjern").click();
  const dialog = page.getByRole("alertdialog", { name: "Fjern bord 2?" });
  await expect(dialog.getByText(/2 i Linde og 2 i Birk/)).toBeVisible();
  await dialog.getByRole("button", { name: "Annuller" }).click();
  await expect(table(page, 2)).toHaveAttribute("aria-pressed", "true");
  // Escape only closes the question. Once more, and the table isn't chosen either.
  await button(page, "Fjern").click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(table(page, 2)).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(table(page, 2)).toHaveAttribute("aria-pressed", "false");
  await table(page, 2).click();
  await button(page, "Fjern").click();
  await dialog.getByRole("button", { name: "Fjern" }).click();
  await expect(dialog).toBeHidden();
  await expect(button(page, "Nyt bord")).toBeFocused();
  await expect(page.getByRole("button", { name: /^Bord 2\b/ })).toHaveCount(0);

  await second.bringToFront();
  await button(second, "Bland igen").click();
  await expect(button(second, "Genindlæs siden")).toBeVisible();
  await button(second, "Genindlæs siden").click();
  await expect(second.locator("[data-seat]")).toHaveCount(22);
  expect(await plan(second)).toEqual([...before.slice(0, 2), ...before.slice(4)]);
  const student = await page.context().newPage();
  await student.goto(publicAddress);
  // The drawing is hidden from screen readers, which get the same information in the list.
  const drawingTable = student.locator('.desk[aria-label="Bord 2"]');
  await expect(drawingTable.locator(".name")).toHaveText(original.slice(2, 4));
  await page.bringToFront();
  await button(page, "Nyt bord").click();
  await expect(table(page, 12)).toHaveAccessibleName("Bord 2");
  await done(page);
  expect((await plan(page)).filter(Boolean)).toHaveLength(22);
  await button(page, "Bland igen").click();
  await saved(page);
  const moved = (await plan(page)).slice(22).filter(Boolean);
  expect(moved).toHaveLength(2);
  await button(page, "Udgiv igen").click();
  await expect(page.getByText("Eleverne kan se planen med koden")).toBeVisible();
  await student.reload();
  for (const name of moved) {
    await expect(drawingTable).toContainText(name);
    const row = student
      .getByRole("listitem")
      .filter({ has: student.getByText(name, { exact: true }) });
    await expect(row.getByText("Bord 2", { exact: true })).toBeVisible();
  }
});

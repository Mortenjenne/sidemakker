import { randomUUID } from "node:crypto";
import { classOfItsOwn } from "./made-up";
import { expect, test, type Page } from "./test";

const rows = (page: Page) => page.getByRole("list", { name: "Elever" }).getByRole("listitem");
const newName = (page: Page) => page.getByLabel("Tilføj en elev");
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const messages = (page: Page) => page.getByRole("region", { name: /Beskeder/ });
const problem = (page: Page) => page.getByRole("main").getByRole("alert");
const tab = (page: Page, name: string) => page.getByRole("link", { name, exact: true }).click();
/** Who sits where, table by table. */
const seats = (page: Page) => page.locator(".name").allTextContents();

/** A class where everyone has a seat, opened on its list of students. */
async function seatedClass(page: Page, like = "Ulige antal") {
  const address = await classOfItsOwn(like, `Elm ${randomUUID().slice(0, 8)}`);
  await page.goto(address);
  await button(page, "Giv alle en plads").click();
  await expect(page.getByText("Gemt.", { exact: true })).toBeVisible();
  const before = await seats(page);
  await tab(page, "Elever");
  await expect(newName(page)).toBeEditable();
  return { address, before };
}

test("a student is added, renamed and removed, and everyone else sits where they sat", async ({
  page,
}) => {
  const { before } = await seatedClass(page);
  await button(page, "Ret Bo").click();
  await expect(page.getByLabel("Nyt navn til Bo")).toBeFocused();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("Birk");
  await page.keyboard.press("Enter");
  await expect(button(page, "Ret Birk")).toBeFocused();
  await button(page, "Fjern Alma").click();
  await expect(page.getByText("Alma er fjernet.")).toBeVisible();
  await expect(rows(page)).toHaveCount(22);
  await newName(page).fill("Dagny");
  await page.keyboard.press("Enter");
  await expect(rows(page).filter({ hasText: "Dagny" })).toBeVisible();
  // Ready for the next one.
  await expect(newName(page)).toHaveValue("");
  await expect(newName(page)).toBeFocused();

  await tab(page, "Plan");
  await expect(page.getByText("1 elev venter på en plads.")).toBeVisible();
  const expected = before.map((name) => (name === "Bo" ? "Birk" : name === "Alma" ? "" : name));
  expect(await seats(page)).toEqual(expected);
});

test("undo brings the student and the seat back", async ({ page }) => {
  const { before } = await seatedClass(page);
  await button(page, "Fjern Noah").click();
  await expect(rows(page)).toHaveCount(22);
  expect((await button(page, "Fortryd").boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await button(page, "Fortryd").click();
  await expect(rows(page)).toHaveCount(23);
  await expect(page.getByText("Noah er tilbage.")).toBeVisible();
  await tab(page, "Plan");
  await expect(page.getByText("Alle 23 har fået en plads.")).toBeVisible();
  expect(await seats(page)).toEqual(before);
});

test("the keyboard can undo right after removing someone", async ({ page }) => {
  await seatedClass(page);
  await button(page, "Fjern Noah").press("Enter");
  await expect(page.getByRole("heading", { name: "Elever", exact: true })).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(button(page, "Fortryd")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(rows(page)).toHaveCount(23);
});

test("a name that is in the class already needs a letter", async ({ page }) => {
  await seatedClass(page);
  await newName(page).fill("alma");
  await button(page, "Tilføj").click();
  await expect(problem(page)).toContainText("Giv hver et bogstav");
  await expect(newName(page)).toBeFocused();
  await newName(page).fill("Alma S");
  await expect(problem(page)).toHaveCount(0);
  await button(page, "Tilføj").click();
  await expect(problem(page)).toContainText("Alma skal også have et bogstav");
  await expect(rows(page)).toHaveCount(23);

  await button(page, "Ret Alma").click();
  await page.getByLabel("Nyt navn til Alma").fill("Alma K");
  await button(page, "Gem").click();
  await expect(rows(page).filter({ hasText: "Alma K" })).toBeVisible();
  await button(page, "Tilføj").click();
  await expect(rows(page)).toHaveCount(24);
});

test("a full name is asked about, and nothing is saved by Escape", async ({ page }) => {
  await seatedClass(page);
  await newName(page).fill("Dagny Berg");
  await button(page, "Tilføj").click();
  await expect(problem(page)).toContainText("Ligner et fuldt navn");
  // The answer is below the box, and has to be on the screen without scrolling.
  await expect(button(page, "Brug Dagny B")).toBeInViewport({ ratio: 1 });
  await button(page, "Brug Dagny B").click();
  await expect(rows(page).filter({ hasText: "Dagny B" })).toBeVisible();
  await newName(page).fill("Anne Sofie");
  await button(page, "Tilføj").click();
  await button(page, "Anne Sofie er et fornavn").click();
  await expect(rows(page).filter({ hasText: "Anne Sofie" })).toBeVisible();

  await newName(page).fill("Liv, Otto");
  await button(page, "Tilføj").click();
  await expect(problem(page)).toHaveText("Skriv ét navn ad gangen.");
  await button(page, "Ret Bo").click();
  await page.getByLabel("Nyt navn til Bo").fill("Birk");
  await page.keyboard.press("Escape");
  await expect(button(page, "Ret Bo")).toBeFocused();
  await expect(rows(page).filter({ hasText: "Birk" })).toHaveCount(0);
});

test("students see the old plan until it is published again, and the page says so", async ({
  page,
}) => {
  const { address } = await seatedClass(page, "Eksempel");
  const notice = page.getByText("Eleverne ser stadig den gamle plan.");
  await tab(page, "Plan");
  await button(page, "Udgiv").click();
  const link = page.getByRole("link", { name: "Se siden" });
  await expect(link).toBeVisible();
  const studentPage = (await link.getAttribute("href"))!;
  await tab(page, "Elever");
  await expect(newName(page)).toBeEditable();
  await expect(notice).toHaveCount(0);
  // A removal that is undone leaves nothing to publish. The page asks the server when it is loaded.
  await button(page, "Fjern Bo").click();
  await expect(notice).toBeVisible();
  await button(page, "Fortryd").click();
  await expect(rows(page).filter({ hasText: /^Bo$/ })).toBeVisible();
  await page.reload();
  await expect(newName(page)).toBeEditable();
  await expect(notice).toHaveCount(0);
  await button(page, "Ret Bo").click();
  await page.getByLabel("Nyt navn til Bo").fill("Birk");
  await page.keyboard.press("Enter");
  await expect(notice).toBeVisible();
  await page.reload();
  await expect(notice).toBeVisible();

  await page.goto(studentPage);
  await expect(page.getByText("Bo", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Birk", { exact: true })).toHaveCount(0);
  await page.goto(address);
  await button(page, "Udgiv igen").click();
  await expect(link).toBeVisible();
  await page.goto(studentPage);
  await expect(page.getByText("Birk", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Bo", { exact: true })).toHaveCount(0);
});

test("the same class in two windows: an old window is told, and changes nothing", async ({
  page,
  context,
}) => {
  const { address } = await seatedClass(page);
  const [oldPlan, oldList] = [await context.newPage(), await context.newPage()];
  await oldPlan.goto(address);
  await oldList.goto(`${address}/students`);
  await expect(newName(oldList)).toBeEditable();
  await button(page, "Fjern Noah").click();
  await expect(rows(page)).toHaveCount(22);

  await button(oldPlan, "Bland igen").click();
  await expect(problem(oldPlan)).toContainText("Er klassen ændret i et andet vindue");
  await button(oldList, "Fjern Noah").click();
  await expect(oldList.getByText("Genindlæs siden")).toBeVisible();
  await newName(oldList).fill("Dagny");
  await button(oldList, "Tilføj").click();
  await expect(rows(oldList).filter({ hasText: "Dagny" })).toBeVisible();
  await page.reload();
  await expect(rows(page)).toHaveCount(23);
});

test("an old window can't publish without a student who is new, and is told why", async ({
  page,
  context,
}) => {
  const { address } = await seatedClass(page);
  const oldPlan = await context.newPage();
  await oldPlan.goto(address);
  await newName(page).fill("Dagny");
  await button(page, "Tilføj").click();
  await expect(rows(page)).toHaveCount(24);
  await button(oldPlan, "Udgiv").click();
  await expect(oldPlan.getByText("Planen blev ikke udgivet. Er klassen ændret")).toBeVisible();
});

test("two who must sit together still do after both are removed and brought back", async ({
  page,
}) => {
  await seatedClass(page, "Eksempel");
  for (const name of ["Yusuf", "Åse"]) await button(page, `Fjern ${name}`).click();
  // The first one comes back to a class where the other one still is missing.
  for (const name of ["Yusuf", "Åse"]) {
    const message = messages(page)
      .getByRole("listitem")
      .filter({ hasText: `${name} er fjernet.` });
    await message.getByRole("button", { name: "Fortryd" }).click();
    await expect(page.getByText(`${name} er tilbage.`)).toBeVisible();
  }
  await tab(page, "Plan");
  await page.waitForLoadState();
  // By chance they would hardly sit together every time.
  for (let i = 0; i < 4; i++) {
    await button(page, "Bland igen").click();
    const tables = await page
      .locator(".desk")
      .evaluateAll((desks) =>
        desks.map((desk) => [...desk.querySelectorAll(".name b")].map((name) => name.textContent)),
      );
    expect(tables.map((names) => names.toSorted().join(" + "))).toContain("Yusuf + Åse");
  }
});

test("an undo never takes the keyboard from what is being written", async ({ page }) => {
  await seatedClass(page);
  await button(page, "Fjern Noah").click();
  await button(page, "Fortryd").click();
  const isBack = page.getByText("Noah er tilbage.");
  await expect(isBack).toBeVisible();
  await newName(page).click();
  await page.mouse.move(0, 0);
  await expect(isBack).toHaveCount(0, { timeout: 10_000 });
  await expect(newName(page)).toBeFocused();

  // Neither does an answer that comes late.
  let release!: () => void;
  const wait = new Promise<void>((resolve) => (release = resolve));
  await page.route("/teacher/api/remove-student", async (route) => {
    await wait;
    await route.continue();
  });
  await button(page, "Fjern Noah").click();
  await newName(page).click();
  release();
  await expect(rows(page)).toHaveCount(22);
  await expect(newName(page)).toBeFocused();
});

test("an undo waits until the name is free again", async ({ page }) => {
  const { before } = await seatedClass(page);
  await button(page, "Fjern Noah").click();
  await expect(rows(page)).toHaveCount(22);
  await newName(page).fill("Noah");
  await page.keyboard.press("Enter");
  await expect(rows(page)).toHaveCount(23);
  await button(page, "Fortryd").click();
  await expect(page.getByText("En anden hedder Noah nu")).toBeVisible();
  await button(page, "Ret Noah").click();
  await page.getByLabel("Nyt navn til Noah").fill("Nohr");
  await page.keyboard.press("Enter");
  await expect(button(page, "Ret Nohr")).toBeVisible();
  await button(page, "Prøv igen").click();
  await expect(rows(page)).toHaveCount(24);
  await tab(page, "Plan");
  await expect(page.getByText("1 elev venter på en plads.")).toBeVisible();
  expect(await seats(page)).toEqual(before);
});

test("without an answer the page doesn't pretend, and what was written is kept", async ({
  page,
}) => {
  await seatedClass(page);
  await page.route("/teacher/api/*-student", (route) => route.abort());
  await newName(page).fill("Dagny");
  await button(page, "Tilføj").click();
  await expect(problem(page)).toContainText("Der kom intet svar");
  await expect(newName(page)).toHaveValue("Dagny");
  await button(page, "Fjern Noah").click();
  await expect(messages(page).getByText("Der kom intet svar")).toBeVisible();
  await expect(rows(page)).toHaveCount(23);
  await page.unroute("/teacher/api/*-student");
  await button(page, "Fjern Noah").click();
  await expect(rows(page)).toHaveCount(22);
  // The undo can be tried again too.
  await page.route("/teacher/api/restore-student", (route) => route.abort());
  await button(page, "Fortryd").click();
  await expect(messages(page).getByText("Noah er måske ikke tilbage")).toBeVisible();
  await page.unroute("/teacher/api/restore-student");
  await button(page, "Prøv igen").click();
  await expect(rows(page)).toHaveCount(23);
});

test("long names and the open box fit on the screen without scrolling sideways", async ({
  page,
}) => {
  await seatedClass(page);
  await newName(page).fill("W".repeat(40));
  await button(page, "Tilføj").click();
  await button(page, `Ret ${"W".repeat(40)}`).click();
  const extra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(extra).toBe(0);
});

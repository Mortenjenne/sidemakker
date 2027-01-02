import { randomUUID } from "node:crypto";
import { classOfItsOwn } from "./made-up";
import { expect, test, type Page } from "./test";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const rowsOf = (page: Page, list: string) =>
  page.getByRole("list", { name: list, exact: true }).getByRole("listitem");
const inTheWay = (page: Page) => rowsOf(page, "Regler, der ikke passer sammen");
const why = (page: Page) => page.getByRole("main").getByRole("status");
// Not one that is on its way out.
const toast = (page: Page) => page.locator('[data-sonner-toast]:not([data-removed="true"])');
const dialog = (page: Page) => page.getByRole("dialog");

async function addRule(page: Page, one: string, other: string, kind: "Hver for sig" | "Sammen") {
  await page.getByLabel("Første elev").selectOption(one);
  await page.getByLabel("Anden elev").selectOption(other);
  await button(page, kind).click();
  await expect(page.getByLabel("Første elev")).toHaveValue("");
}

async function newClass(page: Page, students: string[]): Promise<string> {
  const answer = await page.request.post("/teacher/api/create-class", {
    data: { name: `Ask ${randomUUID().slice(0, 8)}`, students },
  });
  return `/teacher/classes/${await answer.json()}`;
}

async function askWhy(page: Page) {
  await button(page, "Giv alle en plads").click();
  await expect(toast(page)).toContainText("Reglerne kan ikke alle følges");
  await expect(toast(page)).toBeInViewport({ ratio: 1 });
  // The class may be watching.
  await expect(toast(page)).not.toContainText("Noah");
  await button(page, "Se hvorfor").click();
  await expect(dialog(page)).toBeVisible();
  await expect(dialog(page)).not.toContainText("Noah");
}

test("I see why the rules can't be followed, remove one, and everyone gets a seat", async ({
  page,
}) => {
  await page.goto(await classOfItsOwn("Umulige regler"));
  await askWhy(page);
  await button(page, "Vis reglerne").click();
  await expect(inTheWay(page)).toHaveCount(23);
  await expect(dialog(page)).toContainText("Klassen har 24 elever, og det er et lige tal");
  await expect(dialog(page)).toContainText("Det handler om Noah");
  await expect(button(page, "Luk")).toBeInViewport({ ratio: 1 });

  // Without an answer nothing is pretended, and it is said where I am looking.
  await page.route("/teacher/api/remove-rule", (route) => route.abort());
  await button(page, "Fjern reglen om Bo og Noah").click();
  await expect(dialog(page).getByRole("alert")).toContainText("Der kom intet svar");
  await expect(inTheWay(page)).toHaveCount(23);
  await page.unroute("/teacher/api/remove-rule");

  await button(page, "Fjern reglen om Bo og Noah").click();
  await expect(dialog(page)).toContainText("Nu kan reglerne følges");
  await expect(inTheWay(page)).toHaveCount(0);
  await dialog(page).getByRole("button", { name: "Giv alle en plads" }).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(page.getByText("Alle 24 har fået en plads.")).toBeVisible();
  const noah = page.locator(".desk").filter({ hasText: "Noah" });
  await expect(noah.locator(".name b").filter({ hasText: /^Bo$/ })).toHaveCount(1);
});

test("the rules are covered again when I close them, also with the keyboard", async ({ page }) => {
  await page.goto(await classOfItsOwn("Umulige regler"));
  await askWhy(page);
  await button(page, "Vis reglerne").press("Enter");
  await expect(inTheWay(page)).toHaveCount(23);
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toHaveCount(0);
  await expect(button(page, "Giv alle en plads")).toBeFocused();
  await askWhy(page);
  await expect(inTheWay(page)).toHaveCount(0);
});

test("when the box is closed before a removal fails, I am still told", async ({ page }) => {
  await page.goto(await classOfItsOwn("Umulige regler"));
  await askWhy(page);
  await button(page, "Vis reglerne").click();
  const { promise: closed, resolve: fail } = Promise.withResolvers<void>();
  await page.route("/teacher/api/remove-rule", async (route) => {
    await closed;
    await route.abort();
  });
  await button(page, "Fjern reglen om Bo og Noah").click();
  await button(page, "Luk").click();
  await expect(dialog(page)).toHaveCount(0);
  fail();
  await expect(toast(page).filter({ hasText: "Der kom intet svar" })).toBeVisible();
});

test("a double click removes only one rule", async ({ page }) => {
  await page.goto(`${await classOfItsOwn("Umulige regler")}/rules`);
  await button(page, "Vis reglerne").click();
  await button(page, "Fjern reglen om Bo og Noah").dblclick({ delay: 150 });
  await expect(page.getByText("Reglen er fjernet.")).toBeVisible();
  await expect(rowsOf(page, "Regler")).toHaveCount(22);
});

test("a rule too many is explained at once, apart from the rules that do no harm", async ({
  page,
}) => {
  const address = await newClass(page, ["Alma", "Bo", "Clara", "Dagny", "Emil"]);
  await page.goto(`${address}/rules`);
  await button(page, "Vis reglerne").click();
  await addRule(page, "Dagny", "Emil", "Hver for sig");
  // Those three can only share a table with Dagny or Emil, and one of them sits alone.
  await addRule(page, "Alma", "Bo", "Hver for sig");
  await addRule(page, "Alma", "Clara", "Hver for sig");
  await addRule(page, "Bo", "Clara", "Hver for sig");
  await expect(rowsOf(page, "Regler")).toHaveCount(4);
  await expect(why(page)).toBeEmpty();
  await addRule(page, "Dagny", "Alma", "Hver for sig");
  await addRule(page, "Dagny", "Bo", "Hver for sig");
  await addRule(page, "Dagny", "Clara", "Hver for sig");

  await expect(why(page)).toContainText("Klassen har 5 elever, og det er et ulige tal");
  await expect(inTheWay(page)).toHaveCount(6);
  // Six rules about four students, so it isn't about one of them.
  await expect(why(page)).not.toContainText("Det handler om");
  await expect(rowsOf(page, "De andre regler")).toHaveText([
    "Dagny og Emil skal sidde hver for sig.",
  ]);
});

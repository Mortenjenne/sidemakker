import { randomUUID } from "node:crypto";
import { classOfItsOwn } from "./made-up";
import { expect, test, type Page } from "./test";

const deleting = "/teacher/api/delete-class";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const question = (page: Page) => page.getByRole("alertdialog");
const nameBox = (page: Page) => question(page).getByRole("textbox");
const problem = (page: Page) => question(page).getByRole("alert");

/** A class that nobody else uses, opened on its plan. */
async function openClass(page: Page) {
  const name = `Elm ${randomUUID().slice(0, 8)}`;
  const address = await classOfItsOwn("Eksempel", name);
  await page.goto(address);
  return { name, address };
}

async function ask(page: Page, name: string) {
  await button(page, `Mere om ${name}`).click();
  await button(page, "Slet klassen").click();
  await expect(question(page)).toBeVisible();
}

const fits = (element: Element) => element.scrollWidth <= element.clientWidth;
const answer = (page: Page) => question(page).getByRole("button", { name: "Slet klassen" });

test("a deleted class is gone, its code is like a wrong one, and another class opens", async ({
  page,
  request,
}) => {
  const { name, address } = await openClass(page);
  await button(page, "Giv alle en plads").click();
  await button(page, "Udgiv").click();
  const plan = (await page.getByRole("link", { name: "Se siden" }).getAttribute("href"))!;
  const open = async (link: string) => {
    const found = await request.get(link);
    return { status: found.status(), body: await found.text() };
  };
  expect((await open(plan)).status).toBe(200);

  await ask(page, name);
  await expect(question(page)).toContainText("Det kan ikke fortrydes");
  await expect(question(page)).toContainText("Sikkerhedskopierne har stadig klassen");
  // However the phone writes the capitals.
  await nameBox(page).fill(` ${name.toUpperCase()} `);
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(/\/teacher\/classes\/\d+$/);
  await expect(page).not.toHaveURL(address);
  await expect(page.getByRole("heading", { name: "Hvem sidder hvor?" })).toBeVisible();
  await expect(page.locator(`[href="${address}"]`)).toHaveCount(0);
  const done = page.getByText(`${name} er slettet.`);
  await expect(done).toBeVisible();
  // It is told once.
  await page.reload();
  await expect(button(page, "Giv alle en plads").or(button(page, "Bland igen"))).toBeVisible();
  await expect(done).toHaveCount(0);
  expect(await open(plan)).toEqual(await open("/plan/ABCD2345"));
  expect((await page.goto(address))?.status()).toBe(404);
});

test("without the right name nothing is deleted", async ({ page }) => {
  const { name, address } = await openClass(page);
  await page.getByRole("link", { name: "Elever", exact: true }).click();
  let asked = 0;
  page.on("request", (request) => void (request.url().endsWith(deleting) && asked++));
  await ask(page, name);
  await expect(nameBox(page)).toBeFocused();
  for (const typed of ["", "Elm", `${name} B`]) {
    await nameBox(page).fill(typed);
    await answer(page).click();
    await expect(problem(page)).toContainText("Der er ikke slettet noget");
    await expect(nameBox(page)).toBeFocused();
  }
  await nameBox(page).fill(name);
  await button(page, "Annuller").click();
  await expect(question(page)).toHaveCount(0);
  await expect(button(page, `Mere om ${name}`)).toBeFocused();

  // The next time it starts afresh, and the keyboard can leave it too.
  await ask(page, name);
  await expect(nameBox(page)).toHaveValue("");
  await expect(problem(page)).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(question(page)).toHaveCount(0);
  expect(asked).toBe(0);
  expect((await page.goto(address))?.status()).toBe(200);
});

test("another window that still shows the class can't save it back", async ({ page, context }) => {
  const { name, address } = await openClass(page);
  const old = await context.newPage();
  await old.goto(address);
  await ask(page, name);
  await nameBox(page).fill(name);
  await answer(page).click();
  await expect(page).not.toHaveURL(address);

  await button(old, "Giv alle en plads").click();
  await expect(old.getByRole("main").getByRole("alert")).toContainText("Planen blev ikke gemt");
  expect((await page.goto(address))?.status()).toBe(404);
  // A plan that can't be saved doesn't hold on to the window of a class that is deleted.
  await ask(old, name);
  await nameBox(old).fill(name);
  await answer(old).click();
  await expect(problem(old)).toContainText("måske allerede slettet");
  // Back can bring a page out of the browser's memory. The tests can't, so they only say that it did.
  await old.evaluate(() =>
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })),
  );
  await expect(old.getByText("Alma", { exact: true })).toHaveCount(0);
  await expect(old.getByText(name)).toHaveCount(0);
});

test("a class can be deleted while its plan can't be saved", async ({ page }) => {
  const { name, address } = await openClass(page);
  await page.route("/teacher/api/save-plan", (route) => route.abort());
  let asked = false;
  page.on("dialog", (dialog) => {
    asked = true;
    void dialog.accept();
  });
  await button(page, "Giv alle en plads").click();
  await expect(page.getByText("Planen blev ikke gemt")).toBeVisible();
  await ask(page, name);
  await nameBox(page).fill(name);
  await answer(page).click();
  await expect(page).not.toHaveURL(address);
  await expect(page.getByRole("heading", { name: "Hvem sidder hvor?" })).toBeVisible();
  expect(asked).toBe(false);
});

test("if the answer is lost, I am told, also if I have closed the question", async ({ page }) => {
  const { name, address } = await openClass(page);
  const closed = Promise.withResolvers<void>();
  await page.route(deleting, async (route) => {
    await closed.promise;
    await route.abort();
  });
  await ask(page, name);
  await nameBox(page).fill(name);
  await answer(page).click();
  await expect(question(page).getByRole("button", { name: "Sletter …" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(question(page)).toHaveCount(0);
  closed.resolve();
  await expect(page.getByText("Der kom intet svar, så klassen er måske slettet")).toBeVisible();
  await page.unroute(deleting);
  await ask(page, name);
  await nameBox(page).fill(name);
  await answer(page).click();
  await expect(page).not.toHaveURL(address);
});

test("the question fits on the screen with a long name, and is easy to press", async ({ page }) => {
  const name = "W".repeat(40);
  await page.goto(await classOfItsOwn("Eksempel", name));
  const size = (await button(page, `Mere om ${name}`).boundingBox())!;
  expect(Math.min(size.width, size.height)).toBeGreaterThanOrEqual(44);
  await button(page, `Mere om ${name}`).click();
  await expect(button(page, "Slet klassen")).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Escape");
  await ask(page, name);
  expect(await question(page).evaluate(fits)).toBe(true);
  expect(await page.locator("html").evaluate(fits)).toBe(true);
  await expect(answer(page)).toBeInViewport({ ratio: 1 });
});

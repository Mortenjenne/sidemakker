import { randomUUID } from "node:crypto";
import { classOfItsOwn } from "./made-up";
import { scan } from "./scan";
import { SHARED_ADDRESS } from "./teacher";
import { expect, test, type Page } from "./test";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const code = (page: Page) => page.locator(".has-code strong");
const view = (page: Page) => page.getByRole("dialog", { name: "QR-kode til klassens plan" });
const question = (page: Page) => page.getByRole("alertdialog", { name: "Giv klassen en ny kode?" });
const replacing = "/teacher/api/replace-code";

const shownCode = async (page: Page) => (await code(page).innerText()).replace(" ", "");

/** A class of its own that the students can see, opened on its plan. */
async function publishedClass(page: Page, name = "Copy"): Promise<void> {
  await page.goto(await classOfItsOwn("Eksempel", name));
  await button(page, "Giv alle en plads").click();
  await button(page, "Udgiv").click();
  await expect(code(page)).toBeVisible();
}

test("a phone that scans the code opens the plan", async ({ page, browser }) => {
  // Someone who writes another address in their request can't change where the code leads.
  const sent = { "x-forwarded-host": "evil.example", forwarded: "host=evil.example" };
  await page.route("**/teacher/classes/*", (route) =>
    route.continue({ headers: { ...route.request().headers(), ...sent } }),
  );
  const name = `Elm ${randomUUID().slice(0, 8)}`;
  await publishedClass(page, name);
  await page.reload();
  const plan = await page.locator(".desk .name b").allTextContents();
  const link = `${SHARED_ADDRESS}/plan/${await shownCode(page)}`;

  await button(page, "Vis QR-kode").click();
  expect(await scan(page)).toBe(link);
  // The class is watching, so there is the link and the code, and nothing else.
  const words = (await view(page).innerText()).split(/\s*\n\s*/).filter(Boolean);
  expect(words).toEqual([link.replace("http://", ""), (await code(page).innerText()).trim()]);
  // Large enough to be read from a seat in the classroom.
  const letters = view(page).getByText((await code(page).innerText()).trim());
  expect(await letters.evaluate((it) => parseFloat(getComputedStyle(it).fontSize))).toBeGreaterThan(
    39,
  );
  const size = page.viewportSize()!;
  expect(await view(page).boundingBox()).toEqual({ x: 0, y: 0, ...size });
  const picture = (await page.getByRole("img", { name: "QR-kode" }).boundingBox())!;
  expect(picture.width).toBeGreaterThan(Math.min(size.width, size.height) * 0.8);
  expect(await view(page).evaluate((all) => all.scrollHeight <= all.clientHeight)).toBe(true);

  const phone = await browser.newPage();
  await phone.goto(link);
  await expect(phone.getByRole("heading", { level: 1 })).toHaveText("Find din plads");
  expect(await phone.locator(".desk .name b").allTextContents()).toEqual(plan);
  await phone.close();

  await page.keyboard.press("Escape");
  await expect(view(page)).toHaveCount(0);
  await expect(button(page, "Vis QR-kode")).toBeFocused();
  await button(page, "Vis QR-kode").click();
  await button(page, "Luk").click();
  await expect(view(page)).toHaveCount(0);
});

test("with a new code the old link is like any wrong code", async ({ page, request }) => {
  await publishedClass(page);
  const old = await shownCode(page);
  const open = async (typed: string) => {
    const answer = await request.get(`/plan/${typed}`);
    return { status: answer.status(), body: await answer.text() };
  };
  expect((await open(old)).status).toBe(200);

  // Changing my mind changes nothing, and the keyboard starts at the safe answer.
  await button(page, "Ny kode").click();
  await expect(question(page)).toContainText("holder op med at virke");
  await expect(question(page).getByRole("button", { name: "Annuller" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(question(page)).toHaveCount(0);
  await expect(button(page, "Ny kode")).toBeFocused();
  expect((await open(old)).status).toBe(200);

  await button(page, "Ny kode").click();
  await question(page).getByRole("button", { name: "Lav en ny kode" }).click();
  await expect(question(page)).toHaveCount(0);
  await expect(page.getByText("Klassen har fået en ny kode", { exact: true })).toBeVisible();
  const fresh = await shownCode(page);
  expect(fresh).not.toBe(old);
  expect(await open(old)).toEqual(await open("ABCD2345"));
  expect((await open(old)).status).toBe(404);
  expect((await open(fresh)).status).toBe(200);
  await button(page, "Vis QR-kode").click();
  expect(await scan(page)).toBe(`${SHARED_ADDRESS}/plan/${fresh}`);

  // It is still the code after a reload, and after the next plan.
  await page.reload();
  expect(await shownCode(page)).toBe(fresh);
  await button(page, "Bland igen").click();
  await button(page, "Udgiv igen").click();
  await expect(page.getByRole("link", { name: "Se siden" })).toHaveAttribute(
    "href",
    `/plan/${fresh}`,
  );
});

/** Asks for a new code. The server makes it, but the page never hears about it. Gives the code. */
async function loseTheAnswer(page: Page): Promise<string> {
  let made = "";
  await page.route(replacing, async (route) => {
    made = (await (await route.fetch()).json()) as string;
    await route.abort();
  });
  await button(page, "Ny kode").click();
  await button(page, "Lav en ny kode").click();
  await expect(question(page).getByRole("alert")).toContainText("Der kom intet svar");
  await page.unroute(replacing);
  return made;
}

test("if the answer is lost, I am told, and asking again gives the code that came", async ({
  page,
}) => {
  await publishedClass(page);
  const old = await shownCode(page);
  const made = await loseTheAnswer(page);

  // Until somebody knows, the class isn't shown a code that may be dead.
  await button(page, "Annuller").click();
  await expect(question(page)).toHaveCount(0);
  // All of it, because the question has nearly the same words, and is still on the page for a moment.
  await expect(page.getByText("Koden er måske skiftet. Genindlæs siden, og se den.")).toBeVisible();
  await expect(button(page, "Vis QR-kode")).toHaveCount(0);

  await button(page, "Ny kode").click();
  await button(page, "Lav en ny kode").click();
  await expect(question(page)).toHaveCount(0);
  expect(made).not.toBe(old);
  expect(await shownCode(page)).toBe(made);
  await expect(button(page, "Vis QR-kode")).toBeVisible();
});

test("after a lost answer, a no doesn't bring the old code back, but publishing tells which it is", async ({
  page,
}) => {
  await publishedClass(page);
  const made = await loseTheAnswer(page);
  // Logged out in the meantime, for example.
  await page.route(replacing, (route) => route.fulfill({ status: 401, json: null }));
  await button(page, "Lav en ny kode").click();
  await expect(question(page).getByRole("alert")).toContainText("Koden er måske skiftet");
  await button(page, "Annuller").click();
  await expect(button(page, "Vis QR-kode")).toHaveCount(0);

  await button(page, "Bland igen").click();
  await button(page, "Udgiv igen").click();
  await expect(button(page, "Vis QR-kode")).toBeVisible();
  await expect(page.getByText("Koden er måske skiftet")).toHaveCount(0);
  expect(await shownCode(page)).toBe(made);
});

test("a no is told, also if I have closed the question", async ({ page }) => {
  await publishedClass(page);
  await button(page, "Bland igen").click();
  const closed = Promise.withResolvers<void>();
  await page.route(replacing, async (route) => {
    await closed.promise;
    await route.fulfill({ status: 401, json: null });
  });
  await button(page, "Ny kode").click();
  await button(page, "Lav en ny kode").click();
  await page.keyboard.press("Escape");
  await expect(question(page)).toHaveCount(0);
  // Until the answer comes nobody knows the code, so nothing else can be done with it.
  const isBlocked = (name: string) =>
    expect(button(page, name)).toHaveAttribute("aria-disabled", "true");
  for (const name of ["Vis QR-kode", "Ny kode", "Udgiv igen"]) {
    await isBlocked(name);
    await button(page, name).click({ force: true });
  }
  await expect(page.getByRole("dialog").or(question(page))).toHaveCount(0);
  await expect(page.getByText("Eleverne ser den gamle plan")).toBeVisible();
  closed.resolve();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Koden blev ikke skiftet");
  await expect(button(page, "Vis QR-kode")).toBeVisible();
  // Old news is gone when I ask again.
  await button(page, "Ny kode").click();
  await expect(page.getByText("Koden blev ikke skiftet")).toHaveCount(0);
});

test("a class that isn't published has nothing to share, and says so", async ({ page }) => {
  await page.goto(await classOfItsOwn("Eksempel"));
  await button(page, "Giv alle en plads").click();
  await expect(page.getByText("Eleverne kan ikke se planen endnu.")).toBeVisible();
  await expect(button(page, "Vis QR-kode")).toHaveCount(0);
  await expect(button(page, "Ny kode")).toHaveCount(0);
});

test("a class with a new student can still be shared, and its code stopped", async ({ page }) => {
  await publishedClass(page);
  const shown = await shownCode(page);
  await page.getByRole("link", { name: "Elever", exact: true }).click();
  await button(page, "Fjern Alma").click();
  await expect(page.getByText("Alma er fjernet.")).toBeVisible();
  await page.getByLabel("Tilføj en elev").fill("Dagny");
  await page.keyboard.press("Enter");
  await expect(button(page, "Ret Dagny")).toBeVisible();
  await page.getByRole("link", { name: "Plan", exact: true }).click();
  await expect(page.getByText("1 elev venter på en plads.")).toBeVisible();
  expect(await shownCode(page)).toBe(shown);
  await expect(button(page, "Vis QR-kode")).toBeVisible();
  await expect(button(page, "Ny kode")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Udgiv/ })).toHaveCount(0);
});

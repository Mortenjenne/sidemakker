import type { Browser } from "@playwright/test";
import { classOfItsOwn, publishedPlan } from "./made-up";
import { expect, test, type Page } from "./test";

const shuffle = (page: Page) => page.getByRole("button", { name: /Giv alle en plads|Bland igen/ });
const publish = (page: Page) => page.getByRole("button", { name: /^Udgiv/ });
const box = (page: Page) => page.getByRole("textbox", { name: "Klassens kode" });
const code = (page: Page) => page.locator(".code-card strong");

/** Everyone's name in the order of the seats. */
const seats = (page: Page) => page.locator(".desk .name b").allTextContents();

async function studentOpens(browser: Browser, typed: string): Promise<Page> {
  const student = await browser.newPage();
  await student.goto("/");
  await box(student).fill(typed);
  await box(student).press("Enter");
  await expect(student.getByRole("heading", { level: 1 })).toHaveText("Find din plads");
  return student;
}

test("the whole journey: seat, publish, and find your seat with the code", async ({
  page,
  browser,
}) => {
  await page.goto(await classOfItsOwn("Eksempel"));
  await expect(publish(page)).toHaveCount(0);
  await shuffle(page).click();
  await expect(page.getByText("Eleverne kan ikke se planen endnu.")).toBeVisible();
  await expect(code(page)).toHaveCount(0);

  await publish(page).click();
  await expect(page.getByText("Eleverne kan se planen.")).toBeVisible();
  await expect(publish(page)).toHaveCount(0);
  const typed = (await code(page).innerText()).toLowerCase();
  const plan = await seats(page);

  const student = await studentOpens(browser, typed);
  expect(await seats(student)).toEqual(plan);

  // A newer draft stays between the teacher and the rules until it is published.
  await shuffle(page).click();
  await expect(page.getByText("Eleverne ser stadig den plan, du udgav sidst.")).toBeVisible();
  await expect(page.getByRole("status").first()).toContainText("Gemt.");
  await student.reload();
  expect(await seats(student)).toEqual(plan);

  // The page still knows after a reload.
  await page.reload();
  await expect(page.getByText("Eleverne ser stadig den plan, du udgav sidst.")).toBeVisible();
  await publish(page).click();
  await expect(page.getByText("Eleverne kan se planen.")).toBeVisible();
  expect((await code(page).innerText()).toLowerCase()).toBe(typed);
  const newPlan = await seats(page);
  await student.reload();
  expect(await seats(student)).toEqual(newPlan);
  await page.reload();
  await expect(page.getByText("Eleverne kan se planen.")).toBeVisible();
  await student.close();
});

test("nothing that is sent to a student reveals the rules, or that there are any", async ({
  browser,
}) => {
  const plan = await publishedPlan();
  const student = await browser.newPage();
  const sent: Promise<string>[] = [];
  student.on("response", async (response) => {
    sent.push(response.text().then((body) => JSON.stringify(response.headers()) + body));
  });
  await student.goto(`/plan/${plan}`, { waitUntil: "networkidle" });
  const everything = (await Promise.all(sent)).join("\n");
  expect(everything).toContain("Yusuf");
  // No rules, no ids, and no word about classes or drafts.
  expect(everything).not.toMatch(/apart|together|rule|regel|draft|kladde|klasse=|class_?id/i);
  expect(everything).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}/i);
  await student.close();
});

test("if publishing fails I am told, and can try again", async ({ page }) => {
  await page.goto(await classOfItsOwn("Eksempel"));
  await shuffle(page).click();
  await expect(page.getByRole("status").first()).toContainText("Gemt.");
  await page.route("/laerer?*", (route) => route.abort());
  await publish(page).click();
  await expect(page.getByText("Planen blev ikke udgivet.")).toBeVisible();
  await expect(code(page)).toHaveCount(0);
  await page.unroute("/laerer?*");
  await publish(page).click();
  await expect(code(page)).toBeVisible();
  await expect(page.getByText("Planen blev ikke udgivet.")).toHaveCount(0);
});

test("someone who guesses is slowed down, but a classmate with the right code isn't", async ({
  request,
}) => {
  const plan = await publishedPlan();
  const wrong = () => request.get("/plan/ABCD2345");
  for (let i = 0; i < 40; i++) expect((await wrong()).status()).toBe(404);

  const start = Date.now();
  expect((await wrong()).status()).toBe(404);
  expect(Date.now() - start).toBeGreaterThan(1500);

  // The same address, while more guesses are waiting.
  const guesses = [wrong(), wrong(), wrong()];
  const right = Date.now();
  expect((await request.get(`/plan/${plan}`)).status()).toBe(200);
  expect(Date.now() - right).toBeLessThan(1000);
  await Promise.all(guesses);

  // A flood from one address is turned away instead of filling the line.
  const flood = await Promise.all(Array.from({ length: 60 }, wrong));
  expect(flood.filter((answer) => answer.status() === 429).length).toBeGreaterThan(0);
});

import type { Browser } from "@playwright/test";
import { classOfItsOwn, publishedPlan } from "./made-up";
import { expect, test, type Page } from "./test";

const shuffle = (page: Page) => page.getByRole("button", { name: /Giv alle en plads|Bland igen/ });
const publish = (page: Page) => page.getByRole("button", { name: /^Udgiv/ });
const publishing = "/teacher/api/publish-plan";
const box = (page: Page) => page.getByRole("textbox", { name: "Klassens kode" });
const code = (page: Page) => page.locator(".has-code strong");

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

/** The code and the messages must not hide behind the button at the bottom of a phone. */
async function expectInSight(page: Page, what = code(page)) {
  const card = (await what.boundingBox())!;
  const bar = (await page.locator(".bar").boundingBox())!;
  expect(card.y + card.height <= bar.y || card.y >= bar.y + bar.height).toBe(true);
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
  await expect(page.getByText("Eleverne kan se planen med koden")).toBeVisible();
  await expect(page.getByText("Planen er udgivet", { exact: true })).toBeVisible();
  await expect(publish(page)).toHaveCount(0);
  const typed = (await code(page).innerText()).toLowerCase();
  await expectInSight(page);
  const plan = await seats(page);

  const student = await studentOpens(browser, typed);
  expect(await seats(student)).toEqual(plan);

  // A newer draft stays between the teacher and the rules until it is published.
  await shuffle(page).click();
  await expect(page.getByText("Eleverne ser den gamle plan")).toBeVisible();
  await expect(page.getByRole("status").first()).toContainText("Gemt.");
  await expectInSight(page);
  await student.reload();
  expect(await seats(student)).toEqual(plan);

  // The page still knows after a reload.
  await page.reload();
  await expect(page.getByText("Eleverne ser den gamle plan")).toBeVisible();
  await publish(page).click();
  await expect(page.getByText("Eleverne kan se planen med koden")).toBeVisible();
  expect((await code(page).innerText()).toLowerCase()).toBe(typed);
  const newPlan = await seats(page);
  await student.reload();
  expect(await seats(student)).toEqual(newPlan);
  await page.reload();
  await expect(page.getByText("Eleverne kan se planen med koden")).toBeVisible();
  await expect(page.getByRole("link", { name: "Se siden" })).toHaveAttribute(
    "href",
    `/plan/${typed.replace(" ", "").toUpperCase()}`,
  );

  // A new shuffle after a reload is not what the students see either.
  await shuffle(page).click();
  await expect(page.getByText("Eleverne ser den gamle plan")).toBeVisible();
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
  expect(everything).not.toMatch(/apart|together|rule|reg(el|ler)|draft|kladde|klasse=|class_?id/i);
  expect(everything).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}/i);

  // Everything on the start page, also the scripts, says nothing about the teacher's side of it.
  sent.length = 0;
  await student.goto("/", { waitUntil: "networkidle" });
  const start = (await Promise.all(sent)).join("\n");
  expect(start).toContain("Klassens kode");
  expect(start).not.toMatch(/reg(el|ler)|Bland igen|udgiv|laerer|teacher/i);
  await student.close();
});

test("without an answer I am told that nobody knows, and can try again", async ({ page }) => {
  await page.goto(await classOfItsOwn("Eksempel"));
  await shuffle(page).click();
  await expect(page.getByRole("status").first()).toContainText("Gemt.");
  await page.route(publishing, (route) => route.abort());
  await publish(page).press("Enter");
  await expect(page.getByText("Intet svar på udgivelsen", { exact: true })).toBeVisible();
  const message = page.getByText("Måske blev den ikke udgivet");
  await expectInSight(page, message);
  await expect(code(page)).toHaveCount(0);

  // The keyboard is still where it was.
  await expect(publish(page)).toBeFocused();
  await page.unroute(publishing);
  await page.keyboard.press("Enter");
  await expect(code(page)).toBeVisible();
  await expect(message).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Se siden" })).toBeFocused();

  // It says nothing about the next plan.
  await page.route(publishing, (route) => route.abort());
  await shuffle(page).click();
  await publish(page).click();
  await expectInSight(page, message);
  await shuffle(page).click();
  await expect(message).toHaveCount(0);
  await expect(page.getByText("Eleverne ser den gamle plan")).toBeVisible();
});

test("if no answer ever comes, the button can be used again after ten seconds", async ({
  page,
}) => {
  await page.goto(await classOfItsOwn("Eksempel"));
  await shuffle(page).click();
  await expect(page.getByRole("status").first()).toContainText("Gemt.");
  await page.clock.install();
  await page.route(publishing, () => {});
  await publish(page).click();
  await page.clock.runFor(9_000);
  await expect(page.getByRole("button", { name: "Udgiver" })).toHaveAttribute(
    "aria-disabled",
    "true",
  );
  await page.clock.runFor(1_500);
  await expect(page.getByText("Måske blev den ikke udgivet")).toBeVisible();
  await expect(publish(page)).toBeEnabled();
});

test("publishing saves the plan too, also when saving had failed", async ({ page }) => {
  await page.goto(await classOfItsOwn("Eksempel"));
  await page.route("/teacher/api/*", (route) => route.abort());
  await shuffle(page).click();
  await expect(page.getByText("Planen blev ikke gemt")).toBeVisible();
  await page.unroute("/teacher/api/*");
  await publish(page).click();
  await expect(page.getByText("Eleverne kan se planen med koden")).toBeVisible();
  await expect(page.getByText("Planen blev ikke gemt")).toHaveCount(0);
  const plan = await seats(page);
  await page.reload();
  expect(await seats(page)).toEqual(plan);
  await expect(page.getByText("Eleverne kan se planen med koden")).toBeVisible();
});

test("someone who guesses is slowed down, but a classmate with the right code isn't", async ({
  request,
  page,
}) => {
  const plan = await publishedPlan();
  const wrong = () => request.get("/plan/ABCD2345");
  for (let i = 0; i < 40; i++) expect((await wrong()).status()).toBe(404);

  const start = Date.now();
  expect((await wrong()).status()).toBe(404);
  expect(Date.now() - start).toBeGreaterThan(1500);

  // The same address, in the middle of a flood of guesses, typed in the box like a classmate would.
  const guessing = setInterval(() => void wrong().catch(() => {}), 5);
  await page.goto("/");
  for (let i = 0; i < 3; i++) {
    await box(page).fill(plan);
    const right = Date.now();
    await box(page).press("Enter");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Find din plads");
    expect(Date.now() - right).toBeLessThan(1500);
    await page.goto("/");
  }
  clearInterval(guessing);
});

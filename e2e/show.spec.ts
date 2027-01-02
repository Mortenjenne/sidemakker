import type { BrowserContext } from "@playwright/test";
import { groupsClass, horseshoeClass, classOfItsOwn } from "./made-up";
import { again, button, open, saved, seat, waiting } from "./seats";
import { EMAIL, givePassword, knownDevice } from "./teacher";
import { expect, type Page, test } from "./test";

const NOT_READY = "Planen er ikke klar. Åbn den for at se hvorfor.";
const start = (page: Page) => button(page, "Start");
const finished = (page: Page) => button(page, "Se igen");
/** Each table in the drawing: its number, who sits there, and how it stands. */
const tables = (page: Page) =>
  page.locator(".desk").evaluateAll((desks) =>
    desks.map((desk) => ({
      table: desk.getAttribute("aria-label"),
      names: [...desk.querySelectorAll(".name")].map((name) => name.textContent),
      x: desk instanceof HTMLElement && desk.style.getPropertyValue("--x"),
      y: desk instanceof HTMLElement && desk.style.getPropertyValue("--y"),
      angle: desk instanceof HTMLElement && desk.style.getPropertyValue("--angle"),
    })),
  );

const toShow = (page: Page) => page.getByRole("link", { name: "Vis for klassen" });

/** From the planner over the tab with the shows. Gives the browser's new tab, and goes back. */
async function showClass(page: Page, context: BrowserContext): Promise<Page> {
  const planner = page.url();
  await page.getByRole("link", { name: "Show", exact: true }).click();
  const opened = context.waitForEvent("page");
  await toShow(page).click();
  const show = await opened;
  await expect(start(show)).toBeVisible();
  await page.goto(planner);
  return show;
}

/** For what comes after "Start". A machine without a graphics card needs a while to get the city ready. */
const IN_A_WHILE = { timeout: 60_000 };
/** Waits until the film plays. */
const plays = (show: Page) =>
  expect(show.locator("main[data-stage=playing]")).toBeVisible(IN_A_WHILE);

test.describe.configure({ timeout: 120_000 });

test("from the planner through the whole film to the finished plan", async ({ page, context }) => {
  const names = (await open(page)).filter(Boolean);
  const inPlanner = await tables(page);
  const show = await showClass(page, context);
  await expect(show.getByRole("heading", { level: 1 })).toHaveText("Copy");
  const text = await show.locator("body").innerText();
  for (const name of names) expect(text).not.toContain(name);
  expect(text).not.toMatch(/regel|regler|lås|tilfældig|lodtrækning/i);

  await show.clock.install();
  await start(show).click();
  await show.clock.runFor(1000);
  for (let i = 0; i < 60 && (await show.locator("main[data-stage=playing]").count()) === 0; i++)
    await show.clock.runFor(500);
  await plays(show);
  // To be read, but no link that a tap could hit in the middle of the film.
  await expect(show.getByText("© OpenStreetMap contributors")).toBeVisible();
  await expect(show.getByRole("link")).toHaveCount(0);
  // While everyone is in the air nobody can see the seats, and the buttons are out of the way.
  await show.clock.fastForward(20_000);
  await show.clock.runFor(100);
  await expect(show.getByText("24 i luften")).toBeVisible();
  await expect(show.locator(".desk").first()).toBeHidden();
  await expect(finished(show)).toBeHidden();

  // After 33 seconds the first two are down, and they are neighbours in the plan.
  await show.clock.fastForward(12_800);
  await show.clock.runFor(100);
  const landed = show.locator("[aria-live=polite] span");
  // Asked again and again, because the next two may land while we look.
  await expect(async () => {
    const pair = (await landed.allInnerTexts()).map((name) => name.replace(/^\+\s*/, "").trim());
    expect(pair).toHaveLength(2);
    expect(inPlanner.some((table) => pair.every((name) => table.names.includes(name)))).toBe(true);
  }).toPass();

  await show.clock.fastForward(40_000);
  await show.clock.runFor(1000);
  await expect(finished(show)).toBeVisible();
  expect(await tables(show)).toEqual(inPlanner);
});

test.describe("tables that don't stand in rows", () => {
  for (const [kind, makeClass] of Object.entries({ horseshoeClass, groupsClass }))
    test(`${kind}: the last picture is the same as the plan`, async ({ page, context }) => {
      await page.goto(await makeClass());
      await button(page, "Giv alle en plads").click();
      await saved(page);
      const inPlanner = await tables(page);
      const show = await showClass(page, context);
      await start(show).click();
      await plays(show);
      await show.keyboard.press("Escape");
      await expect(finished(show)).toBeVisible();
      expect(await tables(show)).toEqual(inPlanner);
      // The whole room is on the screen, also on a phone.
      for (const desk of await show.locator(".desk").all())
        await expect(desk).toBeInViewport({ ratio: 1 });
    });
});

test("nothing that is sent to the show reveals the rules or the locks", async ({ page }) => {
  await open(page);
  // Someone is locked too, and the class has rules from before.
  await seat(page, 0).click();
  await button(page, "Lås").click();
  await saved(page);
  await page.goto("about:blank");
  const sent: Promise<[address: string, text: string]>[] = [];
  page.on("response", (answer) => {
    const text = answer.text().catch(() => "");
    sent.push(text.then((body) => [answer.url(), JSON.stringify(answer.headers()) + body]));
  });
  await page.goBack();
  const address = new URL(page.url()).pathname;
  sent.length = 0;
  await page.goto(`${address}/show`, { waitUntil: "networkidle" });
  const atStart = await Promise.all(sent);
  const html = atStart.find(([url]) => url.endsWith("/show"))![1];
  expect(html).toContain("Copy");
  // Not even in what can't be seen.
  expect(html).not.toMatch(/Yusuf|Valdemar|Alma/);

  await start(page).click();
  await plays(page);
  const everything = await Promise.all(sent);
  const plan = everything.find(([url]) => url.endsWith("/load-show"))![1];
  expect(plan).toContain("Yusuf");
  for (const answer of [html, plan]) {
    expect(answer).not.toMatch(/apart|together|locked|randomized|draft/i);
    expect(answer).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}/i);
  }
  // The scripts have no word about it either.
  const scripts = everything.filter(([url]) => /\.(js|css)/.test(url));
  expect(scripts.length).toBeGreaterThan(3);
  for (const [url, text] of scripts)
    expect(text, url).not.toMatch(
      /(?<!\p{L})(regel|regler|reglerne|lås|låst|låse|låses|låste|tilfældigt?|lodtrækning)(?!\p{L})|(add|remove|replace)-rule/iu,
    );
});

test("a tap brings up the way to the end, and the plan stays until I choose", async ({
  page,
  context,
}) => {
  await open(page);
  const show = await showClass(page, context);
  await start(show).click();
  await plays(show);
  const skip = button(show, "Til slutningen");
  await expect(skip).toHaveCSS("opacity", "0");
  await show.mouse.click(200, 300);
  await expect(skip).toHaveCSS("opacity", "1");
  await skip.click();
  await expect(finished(show)).toBeVisible();
  await finished(show).click();
  await plays(show);
  // The keyboard reaches the same button without a tap.
  await show.keyboard.press("Tab");
  await expect(skip).toBeFocused();
  await expect(skip).toHaveCSS("opacity", "1");
  await show.keyboard.press("Enter");
  await expect(finished(show)).toBeVisible();
  const closed = show.waitForEvent("close");
  await button(show, "Luk").click();
  await closed;
});

test("a browser that refuses full screen plays it in the window", async ({ page }) => {
  await open(page);
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = () => Promise.reject(new TypeError("no"));
  });
  await page.goto(`${new URL(page.url()).pathname}/show`);
  await start(page).click();
  await plays(page);
  expect(await page.evaluate(() => document.fullscreenElement)).toBe(null);
  await page.keyboard.press("Escape");
  await expect(finished(page)).toBeVisible();

  // Nobody opened this tab from the planner, so it can't be closed. The class must not see the planner.
  await button(page, "Luk").click();
  await expect(start(page)).toBeVisible();
  await expect(page.locator(".desk")).toHaveCount(0);
  await expect(page).toHaveURL(/\/show$/);
});

test("leaving the full screen while it plays goes to the finished plan", async ({ page }) => {
  await open(page);
  await page.goto(`${new URL(page.url()).pathname}/show`);
  await start(page).click();
  await plays(page);
  await page.waitForFunction(() => document.fullscreenElement !== null);
  // What the browser does with Esc in full screen.
  await page.evaluate(() => document.exitFullscreen());
  await expect(finished(page)).toBeVisible();
});

test("the show has the newest plan, also when its page was opened before the last change", async ({
  page,
  context,
}) => {
  await open(page);
  const show = await showClass(page, context);
  await again(page).click();
  await saved(page);
  const inPlanner = await tables(page);
  await start(show).click();
  await plays(show);
  await show.keyboard.press("Escape");
  await expect(finished(show)).toBeVisible();
  expect(await tables(show)).toEqual(inPlanner);
});

test("the tab with the shows waits until the plan is saved", async ({ page }) => {
  await open(page);
  const tab = page.getByRole("link", { name: "Show", exact: true });
  await page.route("/teacher/api/save-plan", (route) => route.abort());
  await again(page).click();
  await expect(page.getByText("Planen blev ikke gemt")).toBeVisible();
  await tab.click();
  await expect(page).not.toHaveURL(/shows$/);
  await page.unroute("/teacher/api/save-plan");
  await button(page, "Gem igen").click();
  await saved(page);
  await tab.click();
  await expect(toShow(page)).toBeVisible();
});

test("a plan that can't be played gives the same message, whatever is wrong", async ({ page }) => {
  // No plan at all.
  const address = await classOfItsOwn("Eksempel");
  await page.goto(`${address}/shows`);
  await expect(page.getByText("Alle elever skal have en plads")).toBeVisible();
  await expect(toShow(page)).toHaveCount(0);
  await page.goto(`${address}/show`);
  await expect(page.getByText(NOT_READY)).toBeVisible();
  await expect(start(page)).toHaveCount(0);
  await page.getByRole("link", { name: "Åbn planen" }).click();
  await expect(page).toHaveURL(address);

  // A student who waits for a seat.
  await button(page, "Giv alle en plads").click();
  await saved(page);
  await page.goto(`${address}/show`);
  await expect(start(page)).toBeVisible();
  const planner = await page.context().newPage();
  await planner.goto(address);
  await seat(planner, 0).click();
  const answer = planner.waitForResponse("**/teacher/api/save-plan");
  await button(planner, "Tag af pladsen").click();
  expect((await answer).ok()).toBe(true);
  await expect(waiting(planner)).toHaveCount(1);
  // Also when the page of the show was open already.
  await start(page).click();
  await expect(page.getByText(NOT_READY)).toBeVisible(IN_A_WHILE);
});

test("without a connection it says so, and nobody has seen anything", async ({ page }) => {
  await open(page);
  await page.goto(`${new URL(page.url()).pathname}/show`);
  await page.route("/teacher/api/load-show", (route) => route.abort());
  await start(page).click();
  await expect(page.getByText("Der kom intet svar.")).toBeVisible(IN_A_WHILE);
  await page.unroute("/teacher/api/load-show");
  await button(page, "Prøv igen").click();
  await plays(page);
});

test("a bookmark leads through the login to the show, and somebody else's class isn't there", async ({
  page,
  browser,
}, { project }) => {
  await open(page);
  const address = `${new URL(page.url()).pathname}/show`;
  const context = await browser.newContext({ storageState: knownDevice(project.name) });
  const other = await context.newPage();
  const answer = await other.goto(address);
  expect(answer?.status()).toBe(401);
  await givePassword(other, EMAIL);
  await expect(other).toHaveURL(address);
  await expect(start(other)).toBeVisible();

  // A login that ended meanwhile leads back to the show as well.
  await context.clearCookies({ name: "sidemakker" });
  await start(other).click();
  await expect(other.getByLabel("Adgangskode")).toBeVisible(IN_A_WHILE);
  await expect(other).toHaveURL(address);
  await context.close();

  await page.goto("/teacher/classes/999999/show");
  await expect(page.getByRole("heading", { name: "Her er ingen plads" })).toBeVisible();
});

test("the files of the show are behind the login, and small enough to fetch", async ({
  page,
  baseURL,
}) => {
  const stranger = await fetch(`${baseURL}/teacher/shows/parachute/area.json`);
  expect(stranger.status).toBe(401);
  expect(await stranger.text()).not.toContain("houses");

  await open(page);
  const fetched = new Map<string, number>();
  page.on("response", async (answer) => {
    const size = await answer.body().then(gzipped, () => 0);
    if (/\.(js|jpg|glb|json)$/.test(new URL(answer.url()).pathname))
      fetched.set(answer.url(), size);
  });
  await page.goto(`${new URL(page.url()).pathname}/show`);
  await start(page).click();
  await plays(page);
  const all = [...fetched.values()].reduce((sum, size) => sum + size, 0);
  expect(all).toBeGreaterThan(500_000);
  expect(all).toBeLessThan(1_500_000);
});

/** As the web server in front sends it. */
async function gzipped(body: Buffer) {
  const { gzipSync } = await import("node:zlib");
  return Math.min(body.length, gzipSync(body).length);
}

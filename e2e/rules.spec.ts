import { randomUUID } from "node:crypto";
import type { Locator } from "@playwright/test";
import { expect, isListening, test, type Page } from "./test";

const NAMES = ["Alma", "Bo", "Clara", "Dagny", "Emil", "Freja", "Gorm", "Ida"];

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const first = (page: Page) => page.getByLabel("Første elev");
const second = (page: Page) => page.getByLabel("Anden elev");
const rows = (page: Page) => page.getByRole("list", { name: "Regler" }).getByRole("listitem");
const problem = (page: Page) => page.getByRole("main").getByRole("alert");
const tab = (page: Page, name: string) => page.getByRole("link", { name, exact: true }).click();
const broken = (page: Page) => page.getByText("Planen følger ikke alle reglerne.");

/** A class without rules. Gives its address. */
async function newClass(page: Page, students = NAMES): Promise<string> {
  const answer = await page.request.post("/teacher/api/create-class", {
    data: { name: `Elm ${randomUUID().slice(0, 8)}`, students },
  });
  return `/teacher/classes/${await answer.json()}`;
}

async function openRules(page: Page, address: string) {
  await page.goto(`${address}/rules`);
  await button(page, "Vis reglerne").click();
  await expect(first(page)).toBeVisible();
}

async function addRule(page: Page, one: string, other: string, kind: "Hver for sig" | "Sammen") {
  await first(page).selectOption(one);
  await second(page).selectOption(other);
  await button(page, kind).click();
}

/** The names at each table, as "Alma + Bo". */
const tables = (page: Page) =>
  page.locator(".desk").evaluateAll((desks) =>
    desks.map((desk) =>
      [...desk.querySelectorAll(".name b")]
        .map((name) => name.textContent)
        .toSorted()
        .join(" + "),
    ),
  );

async function shuffle(page: Page) {
  await page.getByRole("button", { name: /Giv alle en plads|Bland igen/ }).click();
  await expect(page.getByRole("status").first()).toContainText("Gemt.");
}

test("three rules are made, read as sentences, followed every time, and removed", async ({
  page,
  hasTouch,
}) => {
  const address = await newClass(page);
  const press = (control: Locator) => (hasTouch ? control.tap() : control.click());
  await page.goto(address);
  await press(page.getByRole("link", { name: "Regler", exact: true }));
  await press(button(page, "Vis reglerne"));
  await expect(page.getByText("Der er ingen regler endnu.")).toBeVisible();
  for (const [one, other, kind] of [
    ["Ida", "Bo", "Sammen"],
    ["Clara", "Alma", "Hver for sig"],
    ["Alma", "Dagny", "Hver for sig"],
  ] as const) {
    await first(page).selectOption(one);
    await second(page).selectOption(other);
    await press(button(page, kind));
    await expect(first(page)).toHaveValue("");
  }
  const sentences = [
    "Alma og Clara skal sidde hver for sig.",
    "Alma og Dagny skal sidde hver for sig.",
    "Bo og Ida skal sidde sammen.",
  ];
  await expect(rows(page)).toHaveText(sentences);
  // The messages don't pile up over the list.
  await expect(page.getByText("Reglen er gemt.")).toHaveCount(1);

  await tab(page, "Plan");
  await page.waitForLoadState();
  for (let i = 0; i < 6; i++) {
    await shuffle(page);
    const now = await tables(page);
    expect(now).toContain("Bo + Ida");
    expect(now).not.toContain("Alma + Clara");
    expect(now).not.toContain("Alma + Dagny");
  }

  await tab(page, "Regler");
  await press(button(page, "Vis reglerne"));
  await press(button(page, "Fjern reglen om Alma og Clara"));
  await expect(rows(page)).toHaveText(sentences.slice(1));
  await expect(page.getByText("Reglen er fjernet.")).toBeVisible();
  await openRules(page, address);
  await expect(rows(page)).toHaveText(sentences.slice(1));
});

test("the rules are covered until I ask for them, also after a reload and with the Back button", async ({
  page,
}) => {
  const address = await newClass(page);
  await openRules(page, address);
  await addRule(page, "Alma", "Bo", "Hver for sig");
  await expect(rows(page)).toHaveCount(1);

  const isCovered = async () => {
    await expect(button(page, "Vis reglerne")).toBeVisible();
    await expect(page.getByText("Alma")).toHaveCount(0);
  };
  await page.reload();
  await isCovered();
  await button(page, "Vis reglerne").click();
  // Playwright turns off the browser's own copy of a page that is left. What can be tried is that the
  // page is covered already when it is left.
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pagehide")));
  await isCovered();
  await button(page, "Vis reglerne").click();
  await expect(rows(page)).toHaveCount(1);
  await tab(page, "Plan");
  await expect(page).toHaveURL(address);
  await page.goBack();
  await isCovered();
});

test("the keyboard alone can make three rules and remove one", async ({ page }) => {
  await page.goto(`${await newClass(page)}/rules`);
  await isListening(page);
  await button(page, "Vis reglerne").press("Enter");
  await expect(page.getByRole("heading", { name: "Regler", exact: true })).toBeFocused();
  await page.keyboard.press("Tab");
  for (const other of ["Bo", "Clara", "Dagny"]) {
    await expect(first(page)).toBeFocused();
    await page.keyboard.type("Alma");
    await page.keyboard.press("Tab");
    await expect(second(page)).toBeFocused();
    await page.keyboard.type(other);
    await page.keyboard.press("Tab");
    await expect(button(page, "Hver for sig")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(rows(page).filter({ hasText: other })).toBeVisible();
  }
  await button(page, "Fjern reglen om Alma og Bo").press("Enter");
  await expect(rows(page)).toHaveCount(2);
  await expect(page.getByRole("heading", { name: "Regler", exact: true })).toBeFocused();
});

test("a rule that can't stand next to another is refused, and I am told why", async ({ page }) => {
  await openRules(page, await newClass(page));
  await button(page, "Sammen").click();
  await expect(problem(page)).toHaveText("Vælg to elever først.");
  await addRule(page, "Alma", "Bo", "Sammen");
  await expect(rows(page)).toHaveCount(1);
  await addRule(page, "Bo", "Alma", "Sammen");
  await expect(problem(page)).toHaveText("Den regel er der allerede.");
  await addRule(page, "Bo", "Alma", "Hver for sig");
  await expect(problem(page)).toContainText("Alma og Bo skal sidde sammen.");
  await addRule(page, "Clara", "Alma", "Sammen");
  await expect(problem(page)).toContainText("Alma skal allerede sidde sammen med Bo");
  // What was chosen is still there, and the message goes when something else is chosen.
  await expect(first(page).locator("option:checked")).toHaveText("Clara");
  await second(page).selectOption("Dagny");
  await expect(problem(page)).toHaveCount(0);
  // The same student can't be chosen twice.
  await expect(first(page).getByRole("option", { name: "Dagny" })).toBeDisabled();
  await expect(rows(page)).toHaveCount(1);
});

test("a window that is out of date is told, and breaks nothing", async ({ page, context }) => {
  const address = await newClass(page);
  await openRules(page, address);
  const old = await context.newPage();
  await openRules(old, address);
  await addRule(page, "Alma", "Bo", "Sammen");
  await expect(rows(page)).toHaveCount(1);
  await addRule(old, "Alma", "Clara", "Sammen");
  await expect(problem(old)).toContainText("Genindlæs siden");
  await expect(rows(old)).toHaveCount(0);
  await openRules(old, address);
  await expect(rows(old)).toHaveText(["Alma og Bo skal sidde sammen."]);
});

test("a plan window from before a rule can't break it, and is told", async ({ page, context }) => {
  const address = await newClass(page, ["Alma", "Bo"]);
  const old = await context.newPage();
  await old.goto(address);
  await openRules(page, address);
  await addRule(page, "Alma", "Bo", "Hver for sig");
  await expect(rows(page)).toHaveCount(1);
  // With only two in the class, they always share a table without the rule.
  await button(old, "Giv alle en plads").click();
  await expect(problem(old)).toContainText("genindlæs siden");
  await button(old, "Udgiv").click();
  await expect(old.getByText("Planen blev ikke udgivet")).toBeVisible();
  await old.close();
  await page.goto(address);
  await button(page, "Giv alle en plads").click();
  await expect(page.getByText("Reglerne kan ikke alle følges")).toBeVisible();
});

test("without an answer nothing is pretended, and trying again is safe", async ({ page }) => {
  await openRules(page, await newClass(page));
  // The rule is stored, but the answer is lost on the way.
  await page.route("/teacher/api/*-rule", async (route) => {
    await route.fetch();
    await route.abort();
  });
  await addRule(page, "Alma", "Bo", "Hver for sig");
  await expect(problem(page)).toContainText("Der kom intet svar");
  await expect(rows(page)).toHaveCount(0);
  await expect(first(page).locator("option:checked")).toHaveText("Alma");
  await page.unroute("/teacher/api/*-rule");
  await button(page, "Hver for sig").click();
  await expect(rows(page)).toHaveCount(1);

  await page.route("/teacher/api/*-rule", (route) => route.abort());
  await button(page, "Fjern reglen om Alma og Bo").click();
  await expect(page.getByText("Der kom intet svar")).toBeVisible();
  await expect(rows(page)).toHaveCount(1);
  await page.unroute("/teacher/api/*-rule");
  await button(page, "Fjern reglen om Alma og Bo").click();
  await expect(rows(page)).toHaveCount(0);
});

test("a plan that breaks a new rule stays as it is, and says so without naming anyone", async ({
  page,
}) => {
  const address = await newClass(page);
  await page.goto(address);
  await shuffle(page);
  await expect(broken(page)).toHaveCount(0);
  const before = await tables(page);
  const [one, other] = before.find((names) => names.includes(" + "))!.split(" + ");
  await openRules(page, address);
  await addRule(page, one!, other!, "Hver for sig");
  await expect(rows(page)).toHaveCount(1);

  await tab(page, "Plan");
  await expect(broken(page)).toBeInViewport({ ratio: 1 });
  for (const name of NAMES) await expect(broken(page)).not.toContainText(name);
  expect(await tables(page)).toEqual(before);
  await shuffle(page);
  await expect(broken(page)).toHaveCount(0);
  expect(await tables(page)).not.toContain(`${one} + ${other}`);
});

const pick = <T>(all: T[]) => all[Math.floor(Math.random() * all.length)]!;

test("random rules sent to the address are followed every time the class is seated", async ({
  page,
}) => {
  const names = Array.from({ length: 24 }, (_, i) => `Elev${String(i).padStart(2, "0")}`);
  for (let round = 0; round < 3; round++) {
    const address = await newClass(page, names);
    await openRules(page, address);
    const ids = await first(page)
      .getByRole("option")
      .evaluateAll((all) => all.map((option) => (option as HTMLOptionElement).value).slice(1));
    expect(ids).toHaveLength(24);
    const made: { kind: string; names: string }[] = [];
    const classId = Number(address.split("/").pop());
    for (let i = 0; i < 20; i++) {
      const [one, other] = [pick(ids), pick(ids)];
      const kind = pick(["apart", "apart", "together"]);
      const data = { classId, kind, pair: [one, other] };
      const answer = await page.request.post("/teacher/api/add-rule", { data });
      expect(answer.status()).toBe(200);
      if ((await answer.json()) !== true) continue;
      const pair = [one, other].map((id) => names[ids.indexOf(id)]!);
      made.push({ kind, names: pair.toSorted().join(" + ") });
    }
    expect(made.length).toBeGreaterThan(5);

    await page.goto(address);
    for (let i = 0; i < 4; i++) {
      await shuffle(page);
      const now = await tables(page);
      for (const rule of made) {
        const about = JSON.stringify({ rule, made, now });
        expect(now.includes(rule.names), about).toBe(rule.kind === "together");
      }
    }
    await expect(broken(page)).toHaveCount(0);
  }
});

test("students are sent exactly the same with rules as without", async ({ page, playwright }) => {
  const address = await newClass(page);
  await page.goto(address);
  await shuffle(page);
  await button(page, "Udgiv").click();
  const link = await page.getByRole("link", { name: "Se siden" }).getAttribute("href");
  const student = await playwright.request.newContext({
    baseURL: new URL(page.url()).origin,
    storageState: { cookies: [], origins: [] },
  });
  const sent = async () => {
    const answer = await student.get(link!);
    expect(answer.status()).toBe(200);
    const { date: _, ...headers } = answer.headers();
    return { headers, body: await answer.text() };
  };
  const before = await sent();
  await openRules(page, address);
  await addRule(page, "Alma", "Bo", "Hver for sig");
  await expect(rows(page)).toHaveCount(1);
  await addRule(page, "Clara", "Dagny", "Sammen");
  await expect(rows(page)).toHaveCount(2);
  expect(await sent()).toEqual(before);
  for (const closed of [`${address}/rules`, "/teacher/api/add-rule"]) {
    const answer = await student.get(closed);
    expect(await answer.text()).not.toMatch(/Alma|hver for sig/i);
  }
  await student.dispose();
});

test("the longest names fit on the screen without scrolling sideways", async ({ page }) => {
  const long = ["W".repeat(40), "M".repeat(40)] as const;
  await openRules(page, await newClass(page, [...long]));
  await addRule(page, ...long, "Hver for sig");
  await expect(rows(page)).toHaveCount(1);
  const extra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(extra).toBe(0);
});

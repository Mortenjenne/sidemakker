import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "./test";

const nameBox = (page: Page) => page.getByLabel("Klassens navn");
const studentBox = (page: Page) => page.getByLabel("Elevernes fornavne");
const save = (page: Page) => page.getByRole("button", { name: "Gem klassen" });
const tags = (page: Page) => page.getByRole("list", { name: "Elever" }).getByRole("listitem");
const problem = (page: Page) => page.getByRole("main").getByRole("alert");
/** The page of the new class, with its scripts, so its buttons work. */
async function classIsOpen(page: Page) {
  await expect(page).toHaveURL(/\/teacher\/classes\/\d+$/);
  await page.waitForLoadState();
}
/** Each test has a class of its own, because a name can only be used once. */
const freeName = () => `Bøg ${randomUUID().slice(0, 8)}`;

const NAMES = (
  "Alma Amina Anne-Sophie Bo Christoffer Clara Emil Emma_K Emma_S Freja Ida Laura Maja Mohammed " +
  "Noah Oskar Sebastian Valdemar Wilhelmina Yusuf Zoe Ægir Øyvind Åse"
)
  .split(" ")
  .map((name) => name.replace("_", " "));

test("24 pasted names become a class in the sidebar, and one press seats everyone", async ({
  page,
  hasTouch,
}) => {
  const name = freeName();
  await page.goto("/teacher");
  const classes = page.getByRole("button", { name: "Klasser", exact: true });
  if (hasTouch) await classes.tap();
  await page.getByRole("link", { name: "Ny klasse" }).click();
  await nameBox(page).fill(name);
  await studentBox(page).fill(NAMES.map((student, i) => `${i + 1}. ${student}`).join("\r\n"));
  await expect(tags(page)).toHaveText(NAMES);
  await expect(page.getByText("24 elever")).toBeVisible();
  await save(page).click();

  await classIsOpen(page);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
  if (hasTouch) await classes.tap();
  const link = page.getByRole("navigation", { name: "Klasser" }).getByRole("link", { name });
  await expect(link).toHaveAttribute("aria-current", "true");
  if (hasTouch) await page.getByRole("button", { name: "Luk klasser" }).tap();
  await page.getByRole("button", { name: "Giv alle en plads" }).click();
  await expect(page.getByRole("status").first()).toHaveText("Alle 24 har fået en plads. Gemt.");
});

test("two students with the same name are pointed out, and nothing is lost", async ({ page }) => {
  await page.goto("/teacher/classes/new");
  const name = freeName();
  await nameBox(page).fill(name);
  await studentBox(page).fill("Emma\nBo\nEmma");
  await save(page).click();
  await expect(problem(page)).toHaveText("Se navnene efter, før du gemmer.");
  await expect(studentBox(page)).toHaveValue("Emma\nBo\nEmma");
  const correct = page.getByRole("button", { name: "Ret Emma" });
  await expect(correct).toHaveCount(2);

  // The button goes to that very name, so only the letter has to be written.
  await correct.nth(1).click();
  await page.keyboard.type(" S");
  await expect(studentBox(page)).toHaveValue("Emma\nBo\nEmma S");
  await correct.click();
  await page.keyboard.type(" K");
  await expect(correct).toHaveCount(0);
  await save(page).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
});

test("what looks like a full name is asked about before it is stored", async ({ page }) => {
  await page.goto("/teacher/classes/new");
  let sent = 0;
  page.on("request", (request) => void (request.method() === "POST" && sent++));
  await nameBox(page).fill(freeName());
  await studentBox(page).fill("Alma Berg\nAnne Sofie\nNoah Lind\nIda Holm");
  await save(page).click();
  await expect(problem(page)).toHaveText("Se navnene efter, før du gemmer.");
  expect(sent).toBe(0);

  await page.getByRole("button", { name: "Brug Alma B" }).click();
  await page.getByRole("button", { name: "Anne Sofie er et fornavn" }).click();
  await page.getByRole("button", { name: "Brug alle forslag" }).click();
  await expect(save(page)).toBeFocused();
  await expect(studentBox(page)).toHaveValue("Alma B\nAnne Sofie\nNoah L\nIda H");
  await save(page).click();
  await expect(page.getByRole("listitem")).toHaveText(["Alma B", "Anne Sofie", "Ida H", "Noah L"]);
});

test("surnames in a column of their own are asked about, and never become students", async ({
  page,
}) => {
  await page.goto("/teacher/classes/new");
  await nameBox(page).fill(freeName());
  await studentBox(page).fill("Alma\tBerg\nNoah\tLind");
  await save(page).click();
  await expect(problem(page)).toHaveText("Se navnene efter, før du gemmer.");
  await page.getByRole("button", { name: "Ja, hver linje er én elev" }).click();
  await page.getByRole("button", { name: "Brug alle forslag" }).click();
  await expect(tags(page)).toHaveText(["Alma B", "Noah L"]);

  await studentBox(page).fill("Alma, Bo\nIda, Noah");
  await page.getByRole("button", { name: "Nej, alle er fornavne" }).click();
  await expect(save(page)).toBeFocused();
  await save(page).click();
  await classIsOpen(page);
  await expect(page.getByRole("listitem")).toHaveCount(4);
});

test("a save that fails keeps everything, and trying again works", async ({ page }) => {
  await page.goto("/teacher/classes/new");
  const name = freeName();
  await nameBox(page).fill(name);
  await studentBox(page).fill("Alma, Bo");
  await page.route("/teacher/api/create-class", (route) => route.abort());
  await save(page).click();
  await expect(problem(page)).toContainText("Der kom intet svar");
  await expect(nameBox(page)).toHaveValue(name);
  await expect(studentBox(page)).toHaveValue("Alma, Bo");
  await page.unroute("/teacher/api/create-class");
  await save(page).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);

  await page.goto("/teacher/classes/new");
  await nameBox(page).fill(name);
  await studentBox(page).fill("Clara");
  await save(page).click();
  await expect(problem(page)).toHaveText("Du har allerede en klasse med det navn.");
  await expect(nameBox(page)).toBeFocused();
  await expect(studentBox(page)).toHaveValue("Clara");
});

test("a class needs a name and a student, and can have more students than seats", async ({
  page,
}) => {
  await page.goto("/teacher/classes/new");
  await save(page).click();
  await expect(problem(page)).toHaveText("Giv klassen et navn.");
  await expect(nameBox(page)).toBeFocused();
  await nameBox(page).fill(freeName());
  await page.keyboard.press("Enter");
  await expect(problem(page)).toHaveText("Skriv mindst ét fornavn.");
  await expect(studentBox(page)).toBeFocused();

  await studentBox(page).fill([...NAMES, "Liv", "Otto"].join("\t"));
  await save(page).click();
  await classIsOpen(page);
  await page.getByRole("button", { name: "Giv alle en plads" }).click();
  await expect(page.getByText("2 elever mangler en plads")).toBeVisible();
});

test("the names are never in an address, and the browser asks before they are lost", async ({
  page,
}) => {
  const addresses: string[] = [];
  page.on("request", (request) => void addresses.push(request.url()));
  await page.goto("/teacher/classes/new");
  const asks = () =>
    page.evaluate(() => !window.dispatchEvent(new Event("beforeunload", { cancelable: true })));
  expect(await asks()).toBe(false);
  await nameBox(page).fill(freeName());
  await studentBox(page).fill("Wilhelmina\nBo");
  expect(await asks()).toBe(true);
  await save(page).click();
  await expect(page.getByRole("listitem")).toHaveCount(2);
  expect(addresses.join("\n")).not.toContain("Wilhelmina");
});

test("a long list fits on the screen without scrolling sideways", async ({ page }) => {
  await page.goto("/teacher/classes/new");
  await studentBox(page).fill([...NAMES, "W".repeat(60), `${"Alma".repeat(9)} Berg`].join("\n"));
  await expect(page.getByText("Navnet er for langt.")).toBeVisible();
  const extra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(extra).toBe(0);
});

test("nothing can be written before the page is ready, because it would be lost", async ({
  page,
}) => {
  // The scripts are held back, as on a slow connection.
  let release!: () => void;
  const ready = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/*.js", async (route) => {
    await ready;
    await route.continue();
  });
  await page.goto("/teacher/classes/new", { waitUntil: "commit" });
  await expect(nameBox(page)).not.toBeEditable();
  await expect(studentBox(page)).not.toBeEditable();
  await expect(save(page)).toBeDisabled();
  release();
  await nameBox(page).fill("Bøg");
  await expect(nameBox(page)).toHaveValue("Bøg");
});

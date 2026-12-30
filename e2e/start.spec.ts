import { expect, test, type Page } from "@playwright/test";

const box = (page: Page) => page.getByRole("textbox", { name: "Klassens kode" });
const button = (page: Page) => page.getByRole("button", { name: "Find min plads" });
// Next.js has an empty alert of its own on every page.
const message = (page: Page) => page.getByRole("main").getByRole("alert");

test("one box and one button, and nothing to scroll sideways to", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Sidemakker");
  await expect(page.locator("html")).toHaveAttribute("lang", "da");
  await expect(page.getByRole("textbox")).toHaveCount(1);
  await expect(page.getByRole("button")).toHaveCount(1);
  await expect(page.getByRole("link")).toHaveCount(0);
  const tooWide = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(tooWide).toBe(false);
  // The wall cuts off what is too wide, so that wouldn't show as scrolling.
  await expect(button(page)).toBeInViewport({ ratio: 1 });
});

test("a code without a plan gets a friendly answer, and can be corrected right away", async ({
  page,
  hasTouch,
}) => {
  await page.goto("/");
  await box(page).fill("abcd 2345");
  await (hasTouch ? button(page).tap() : button(page).click());
  await expect(message(page)).toContainText("ingen plan med den kode");
  await expect(box(page)).toHaveValue("abcd 2345");
  await expect(box(page)).toBeFocused();
  await expect(box(page)).toHaveAccessibleDescription(/ingen plan med den kode/);

  // Hold the second answer back for a moment, so the first one can't be mistaken for it.
  const release = Promise.withResolvers<void>();
  await page.route("/", async (route) => {
    await release.promise;
    await route.continue();
  });
  await box(page).fill("efgh 6789");
  await button(page).click();
  await expect(message(page)).toHaveCount(0);
  await expect(box(page)).not.toBeEditable();
  release.resolve();
  await expect(message(page)).toContainText("ingen plan med den kode");
  await expect(box(page)).toHaveValue("efgh 6789");
  await expect(box(page)).toBeEditable();
});

test("an empty box says what to do", async ({ page }) => {
  await page.goto("/");
  await button(page).click();
  await expect(message(page)).toHaveText("Skriv klassens kode i feltet først.");
  await box(page).fill("abcd2345");
  await button(page).click();
  await expect(message(page)).toContainText("ingen plan med den kode");
  await box(page).fill("   ");
  await button(page).click();
  await expect(message(page)).toHaveText("Skriv klassens kode i feltet først.");
});

test("works with the keyboard alone", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(box(page)).toBeFocused();
  await page.keyboard.type("abcd2345");
  await page.keyboard.press("Tab");
  await expect(button(page)).toBeFocused();
  await expect(button(page)).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Enter");
  await expect(message(page)).toContainText("ingen plan med den kode");
  await expect(box(page)).toHaveValue("abcd2345");
});

test("the code is never put in the address", async ({ page }) => {
  await page.goto("/");
  await box(page).fill("abcd2345");
  await box(page).press("Enter");
  await expect(message(page)).toBeVisible();
  await expect(page).toHaveURL("/");
});

test("without a connection there is a way to try again", async ({ page, context }) => {
  await page.goto("/");
  await box(page).fill("abcd2345");
  await context.setOffline(true);
  await button(page).click();
  await expect(page.getByRole("heading")).toHaveText("Vi kunne ikke få svar");
  await context.setOffline(false);
  await page.getByRole("link", { name: "Prøv igen" }).click();
  await expect(box(page)).toBeVisible();
});

test("a wrong address leads back to the box", async ({ page }) => {
  const response = await page.goto("/findes-ikke");
  expect(response?.status()).toBe(404);
  await page.getByRole("link", { name: "Skriv en kode" }).click();
  await expect(box(page)).toBeVisible();
});

test("search engines are told not to list the app", async ({ request }) => {
  for (const address of ["/", "/findes-ikke"]) {
    const response = await request.get(address);
    expect(response.headers()["x-robots-tag"]).toContain("noindex");
  }
});

test("the browser is told to be careful", async ({ request }) => {
  const headers = (await request.get("/")).headers();
  expect(headers["content-security-policy"]).toContain("default-src 'self'");
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["content-security-policy"]).not.toContain("unsafe-eval");
  expect(headers["referrer-policy"]).toBe("same-origin");
  expect(headers["x-content-type-options"]).toBe("nosniff");
});

test.describe("before the JavaScript has arrived", () => {
  test.use({ javaScriptEnabled: false });

  test("the form works just the same", async ({ page }) => {
    await page.goto("/");
    await box(page).fill("abcd 2345");
    await button(page).click();
    await expect(message(page)).toContainText("ingen plan med den kode");
    await expect(box(page)).toHaveValue("abcd 2345");
  });
});

test("a button shows that it is pressed", async ({ page }) => {
  await page.goto("/findes-ikke");
  const link = page.getByRole("link", { name: "Skriv en kode" });
  await link.hover();
  await expect(link).toHaveCSS("transform", "none");
  const before = await link.evaluate((it) => getComputedStyle(it).backgroundColor);
  await page.mouse.down();
  await expect(link).not.toHaveCSS("transform", "none");
  await expect(link).not.toHaveCSS("background-color", before);
});

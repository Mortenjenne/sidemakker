import { publishedPlan } from "./made-up";
import { expect, test } from "./test";

let code: string;
let address: string;

test.beforeAll(async () => {
  code = await publishedPlan();
  address = `/plan/${code}`;
});

test("every name can be read at its table, without scrolling sideways", async ({ page }) => {
  await page.goto(address);
  const names = page.locator(".desk .name b");
  await expect(names).toHaveCount(24);

  const wrong = await names.evaluateAll((all) =>
    all.flatMap((name) => {
      const text = name.getBoundingClientRect();
      const table = name.closest(".top")!.getBoundingClientRect();
      const inside =
        text.left >= table.left &&
        text.right <= table.right &&
        text.top >= table.top &&
        text.bottom <= table.bottom;
      const readable = parseFloat(getComputedStyle(name).fontSize) >= 11;
      return inside && readable ? [] : [name.textContent];
    }),
  );
  expect(wrong).toEqual([]);

  const tooWide = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(tooWide).toBe(false);
});

test("nothing sticks out on the smallest phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  for (const where of ["/", address, "/plan/forkert"]) {
    await page.goto(where);
    const tooWide = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(tooWide, where).toBe(0);
  }
  // These two fit on one screen, and must not scroll into something empty.
  for (const where of ["/", "/plan/forkert"]) {
    await page.goto(where);
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    expect(height, where).toBe(568);
  }
});

test("the tables stand apart, inside the walls", async ({ page }) => {
  await page.goto(address);
  const crowded = await page.evaluate(() => {
    const walls = document.querySelector(".walls")!.getBoundingClientRect();
    const desks = [...document.querySelectorAll(".desk")].map((d) => d.getBoundingClientRect());
    const outside = desks.filter(
      (d) =>
        d.left < walls.left ||
        d.right > walls.right ||
        d.top < walls.top ||
        d.bottom > walls.bottom,
    );
    const touching = desks.filter((a, i) =>
      desks
        .slice(i + 1)
        .some((b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom),
    );
    return outside.length + touching.length;
  });
  expect(crowded).toBe(0);
});

test("the drawing shows the same tables as the list, seen towards the board", async ({ page }) => {
  await page.goto(address);
  const number = page.locator(".desk").filter({ hasText: "Alma" }).locator(".number");
  await expect(number).toBeVisible();
  await expect(number).toHaveText("1");

  const at = async (name: string) =>
    (await page.locator(".desk b", { hasText: name }).boundingBox())!;
  const [alma, noah, emma, oyvind] = await Promise.all(
    ["Alma", "Noah", "Emma K", "Øyvind"].map(at),
  );
  expect(alma!.x).toBeLessThan(noah!.x);
  expect(noah!.x).toBeLessThan(emma!.x);
  expect(alma!.y).toBeLessThan(oyvind!.y);
  const board = (await page.getByText("Tavle").boundingBox())!;
  expect(board.y).toBeLessThan(alma!.y);
});

test("a screen reader gets every name once, in order, with the table", async ({ page }) => {
  await page.goto(address);
  const items = page.getByRole("listitem");
  await expect(items).toHaveCount(24);
  await expect(items.first()).toHaveText("Alma Bord 1 med Noah");
  await expect(items.last()).toHaveText("Åse Bord 5 med Emil");
  await expect(page.locator("div:has(> .drawing-space)")).toHaveAttribute("aria-hidden", "true");
});

test("the page is one small piece of HTML without JavaScript", async ({ page }) => {
  const bodies: Promise<{ url: string; type: string; size: number }>[] = [];
  page.on("response", (response) => {
    bodies.push(
      response.body().then((body) => ({
        url: response.url(),
        type: response.request().resourceType(),
        size: body.length,
      })),
    );
  });
  const problems: string[] = [];
  page.on("console", (message) => problems.push(message.text()));
  const response = await page.goto(address, { waitUntil: "networkidle" });
  const sent = await Promise.all(bodies);

  expect(sent.filter(({ type }) => type === "script")).toEqual([]);
  expect(sent.reduce((sum, { size }) => sum + size, 0)).toBeLessThan(60_000);
  expect(problems).toEqual([]);

  const html = (await response?.text()) ?? "";
  expect(html).toContain("Christoffer");
  expect(html).not.toMatch(/<script|javascript:|\son\w+=|modulepreload|\.js\b/i);
  expect(response?.headers()["content-security-policy"]).toContain("default-src 'none'");
  expect(response?.headers()["content-security-policy"]).not.toContain("script-src");
});

test("search engines are told not to list the plan", async ({ request }) => {
  const response = await request.get(`/plan/${code.slice(0, 4).toLowerCase()}%20${code.slice(4)}`);
  expect(response.status()).toBe(200);
  expect(response.headers()["x-robots-tag"]).toContain("noindex");
  expect(response.headers()["cache-control"]).toBe("no-store");
  expect(await response.text()).toContain('name="robots" content="noindex');
});

test("a code without a plan leads back to the box", async ({ page }) => {
  const response = await page.goto("/plan/abcd2345");
  expect(response?.status()).toBe(404);
  await page.getByRole("link", { name: "Skriv en kode" }).click();
  await expect(page.getByRole("textbox", { name: "Klassens kode" })).toBeVisible();
});

test("an address that was cut off gives the app's ordinary page", async ({ page }) => {
  const problems: string[] = [];
  page.on("console", (message) => problems.push(message.text()));
  for (const cutOff of ["/plan", `${address}/mere`]) {
    const response = await page.goto(cutOff, { waitUntil: "networkidle" });
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("link", { name: "Skriv en kode" })).toBeVisible();
    await expect(page.getByRole("main"), "the styles are gone").toHaveCSS(
      "border-top-width",
      "9px",
    );
  }
  expect(problems.filter((text) => !text.includes("404"))).toEqual([]);
});

test("the plan's address can't end up in the log through the image service", async ({
  request,
}) => {
  const response = await request.get(`/_next/image?url=${address}&w=64&q=75`);
  expect(response.status()).toBe(404);
});

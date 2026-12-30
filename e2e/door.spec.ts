import { classOfItsOwn } from "./made-up";
import { expect, test } from "./test";

test("the teacher's page asks for the password, and tells nothing without it", async ({
  baseURL,
}) => {
  // Not Playwright's own requests, because they send the password along.
  const stranger = (address: string) => fetch(baseURL + address);
  for (const address of ["/laerer", "/laerer?klasse=1", "/laerer?_rsc=1"]) {
    const response = await stranger(address);
    expect(response.status, address).toBe(401);
    expect(response.headers.get("www-authenticate")).toContain("Basic");
    expect(await response.text()).not.toContain("Alma");
  }
  // Other ways of writing the address don't lead around it.
  for (const address of ["/Laerer", "/laerer/", "//laerer", "/laerer%2F", "/x/../laerer"]) {
    const response = await stranger(address);
    expect(await response.text(), address).not.toContain("Alma");
  }
});

test("what the buttons do can't be done from outside", async ({ page, baseURL }) => {
  await page.goto(await classOfItsOwn("Eksempel"));
  await page.getByRole("button", { name: "Giv alle en plads" }).click();
  await expect(page.getByRole("status").first()).toContainText("Gemt.");
  const asked = page.waitForRequest("/laerer/udgiv");
  await page.getByRole("button", { name: "Udgiv" }).click();
  const sent = (await asked).postDataJSON();
  await expect(page.locator(".has-code strong")).toBeVisible();

  // Someone has seen what the button sends, and sends the same with an empty plan and a later number.
  sent.seats = sent.seats.map(() => null);
  sent.turn.number += 100;
  for (const address of ["/laerer/gem", "/laerer/udgiv", "/Laerer/udgiv", "//laerer/udgiv"]) {
    const answer = await fetch(baseURL + address, {
      method: "POST",
      body: JSON.stringify(sent),
      headers: { "Content-Type": "application/json" },
    });
    expect(answer.ok, address).toBe(false);
  }

  await page.reload();
  await expect(page.locator(".desk .name b")).toHaveCount(24);
  await expect(page.getByText("Eleverne kan se planen med koden")).toBeVisible();
});

test("the health check tells which version is running, and nothing else", async ({ request }) => {
  const response = await request.get("/health");
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ version: "local", database: "ok" });
});

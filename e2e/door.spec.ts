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

test("what the buttons do can't be done from outside, not even through another page", async ({
  page,
  baseURL,
}) => {
  await page.goto(await classOfItsOwn("Eksempel"));
  await page.getByRole("button", { name: "Giv alle en plads" }).click();
  await expect(page.getByRole("status").first()).toContainText("Gemt.");
  const asked = page.waitForRequest((request) => request.method() === "POST");
  await page.getByRole("button", { name: "Udgiv" }).click();
  const request = await asked;
  await expect(page.locator(".has-code strong")).toBeVisible();

  // Someone has seen what the button sends, and sends the same with an empty plan.
  const body = request.postData()!.replaceAll(/"[0-9a-f-]{36}"/g, "null");
  // Everything the browser sent, apart from the password.
  const { authorization, ...headers } = await request.allHeaders();
  expect(authorization).toContain("Basic");
  for (const name of Object.keys(headers))
    if (/^:|^(host|connection|content-length)$/.test(name)) delete headers[name];
  const answer = await fetch(`${baseURL}/`, { method: "POST", body, headers });
  console.log(
    answer.status,
    body.slice(0, 120),
    JSON.stringify(headers),
    (await answer.clone().text()).slice(0, 300),
  );
  expect(await answer.text()).not.toMatch(/[2-9A-Z]{8}/);

  await page.reload();
  await expect(page.locator(".desk .name b")).toHaveCount(24);
  await expect(page.getByText("Eleverne kan se planen med koden")).toBeVisible();
});

test("the health check tells which version is running, and nothing else", async ({ request }) => {
  const response = await request.get("/health");
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ version: "local", database: "ok" });
});

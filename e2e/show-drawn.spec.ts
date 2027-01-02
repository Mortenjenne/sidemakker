import { gzipSync } from "node:zlib";
import { button, open } from "./seats";
import { expect, test } from "./test";

/** As the web server in front sends it. */
const gzipped = (body: Buffer) => Math.min(body.length, gzipSync(body).length);

test.describe.configure({ timeout: 120_000 });

test("the film is drawn, and its files are behind the login and small enough to fetch", async ({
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
  await button(page, "Start").click();
  // Really drawn, also without a graphics card. That takes a while.
  await expect(page.locator("main[data-stage=playing]")).toBeVisible({ timeout: 90_000 });
  // The start picture has a few smooth colours, and packs down to much less than a photograph.
  await expect(async () =>
    expect((await page.screenshot()).length).toBeGreaterThan(200_000),
  ).toPass();
  const all = [...fetched.values()].reduce((sum, size) => sum + size, 0);
  expect(all).toBeGreaterThan(500_000);
  expect(all).toBeLessThan(1_500_000);
});

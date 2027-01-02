import type { Locator } from "@playwright/test";
import { crowdedClass } from "./made-up";
import { again, button, middle, open, plan, saved, seat, settled, swapped, waiting } from "./seats";
import { expect, test, type Page } from "./test";

/** Fingers as the browser meets them, because Playwright can only tap. */
async function fingers(page: Page) {
  const session = await page.context().newCDPSession(page);
  const send = (type: string, ...points: { x: number; y: number }[]) =>
    session.send("Input.dispatchTouchEvent", {
      type: type as "touchStart",
      touchPoints: points.map((point, id) => ({ ...point, id })),
    });
  return {
    down: (...at: { x: number; y: number }[]) => send("touchStart", ...at),
    move: async (from: { x: number; y: number }, to: { x: number; y: number }) => {
      for (let i = 1; i <= 8; i++) {
        const part = i / 8;
        const at = { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
        await send("touchMove", at);
      }
    },
    up: () => send("touchEnd"),
    interrupt: () => send("touchCancel"),
  };
}

const inTheAir = (page: Page) => page.locator('[popover="manual"]');

test.describe("with a mouse", () => {
  test.skip(({ hasTouch }) => hasTouch);

  test("a name is dragged to a seat, and back if it is dropped outside", async ({ page }) => {
    const before = await open(page);
    const from = await middle(seat(page, 2));
    const to = await middle(seat(page, 15));
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + 20, from.y, { steps: 3 });
    await expect(inTheAir(page)).toHaveText(before[2]!);
    await page.mouse.move(to.x, to.y, { steps: 5 });
    await expect(seat(page, 15)).toHaveAttribute("data-target", "true");
    await page.mouse.up();
    await expect(inTheAir(page)).toHaveCount(0);
    const after = swapped(before, 2, 15);
    expect(await plan(page)).toEqual(after);
    // Dropping is not a tap as well.
    await expect(page.locator("[data-chosen]")).toHaveCount(0);

    await saved(page);
    await page.reload();
    expect(await plan(page)).toEqual(after);

    const outside = (await page.getByRole("heading", { level: 1 }).boundingBox())!;
    for (const end of ["drop", "Escape"]) {
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(outside.x, outside.y, { steps: 5 });
      await expect(inTheAir(page)).toBeVisible();
      if (end === "Escape") await page.keyboard.press("Escape");
      await page.mouse.up();
      await expect(inTheAir(page)).toHaveCount(0);
      expect(await plan(page)).toEqual(after);
      await expect(page.locator("[data-chosen]")).toHaveCount(0);
    }
  });

  test("someone who waits is dragged to a seat, and to one that is free", async ({ page }) => {
    const before = await open(page);
    await seat(page, 0).click();
    await button(page, "Tag af pladsen").click();
    const drag = async (from: Locator, to: Locator) => {
      const [start, stop] = [await middle(from), await middle(to)];
      await page.mouse.move(start.x, start.y);
      await page.mouse.down();
      await page.mouse.move(stop.x, stop.y, { steps: 5 });
      await page.mouse.up();
      await settled(page);
    };
    await drag(button(page, before[0]!), seat(page, 6));
    await expect(waiting(page)).toHaveText([before[6]!]);
    await drag(button(page, before[6]!), seat(page, 0));
    await expect(waiting(page)).toHaveCount(0);
    expect(await plan(page)).toEqual(swapped(before, 0, 6));
  });

  test("Bland igen in the middle of a drag puts the name down first", async ({ page }) => {
    const before = await open(page);
    await again(page).focus();
    const from = await middle(seat(page, 2));
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + 60, from.y + 40, { steps: 3 });
    await expect(inTheAir(page)).toBeVisible();
    await again(page).evaluate((control: HTMLElement) => control.click());
    await expect(inTheAir(page)).toHaveCount(0);
    const after = await plan(page);
    expect(after).not.toEqual(before);
    await page.mouse.up();
    expect(await plan(page)).toEqual(after);
  });
});

test.describe("with a finger", () => {
  test.skip(({ hasTouch }) => !hasTouch);

  test("a name that is held follows the finger to a seat", async ({ page }) => {
    const before = await open(page);
    const finger = await fingers(page);
    const from = await middle(seat(page, 2));
    const to = await middle(seat(page, 9));
    await finger.down(from);
    await expect(inTheAir(page)).toHaveText(before[2]!);
    const scrolled = await page.evaluate(() => scrollY);
    await finger.move(from, to);
    await expect(seat(page, 9)).toHaveAttribute("data-target", "true");
    expect(await page.evaluate(() => scrollY)).toBe(scrolled);
    await finger.up();
    await expect(inTheAir(page)).toHaveCount(0);
    expect(await plan(page)).toEqual(swapped(before, 2, 9));
    await expect(page.locator("[data-chosen]")).toHaveCount(0);
  });

  test("a quick swipe over a name scrolls the page and moves nobody", async ({ page }) => {
    const before = await open(page);
    const finger = await fingers(page);
    const from = await middle(seat(page, 14));
    await finger.down(from);
    await finger.move(from, { x: from.x, y: from.y - 150 });
    await finger.up();
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(40);
    await page.waitForTimeout(300);
    await expect(inTheAir(page)).toHaveCount(0);
    await expect(page.locator("[data-chosen]")).toHaveCount(0);
    expect(await plan(page)).toEqual(before);
  });

  test("a second finger, or a drag that is interrupted, puts the name back", async ({ page }) => {
    const before = await open(page);
    const finger = await fingers(page);
    const from = await middle(seat(page, 2));
    const to = await middle(seat(page, 9));
    for (const disturb of [() => finger.down(to, from), () => finger.interrupt()]) {
      await finger.down(from);
      await expect(inTheAir(page)).toBeVisible();
      await finger.move(from, to);
      await disturb();
      await expect(inTheAir(page)).toHaveCount(0);
      await finger.up().catch(() => {});
      expect(await plan(page)).toEqual(before);
    }
  });

  test("a name that is dropped outside the room goes back", async ({ page }) => {
    const before = await open(page);
    const finger = await fingers(page);
    const from = await middle(seat(page, 2));
    await finger.down(from);
    await expect(inTheAir(page)).toBeVisible();
    await finger.move(from, await middle(page.getByRole("heading", { level: 1 })));
    await finger.up();
    await expect(inTheAir(page)).toHaveCount(0);
    expect(await plan(page)).toEqual(before);
  });

  test("slow taps swap two, and a slow tap on the same name cancels", async ({ page }) => {
    const before = await open(page);
    const finger = await fingers(page);
    const press = async (place: number) => {
      await finger.down(await middle(seat(page, place)));
      await expect(inTheAir(page)).toBeVisible();
      await finger.up();
      await expect(inTheAir(page)).toHaveCount(0);
    };
    await press(2);
    await press(2);
    await expect(page.locator("[data-chosen]")).toHaveCount(0);
    await press(2);
    await press(9);
    expect(await plan(page)).toEqual(swapped(before, 2, 9));
  });

  test("held and let go on the same spot is a tap", async ({ page }) => {
    await open(page);
    const finger = await fingers(page);
    await finger.down(await middle(seat(page, 2)));
    await expect(inTheAir(page)).toBeVisible();
    await finger.up();
    await expect(inTheAir(page)).toHaveCount(0);
    await expect(seat(page, 2)).toHaveAttribute("aria-pressed", "true");
  });
});

test("where tables touch, a phone scrolls sideways and the names can be read", async ({
  page,
  hasTouch,
}) => {
  await page.goto(await crowdedClass());
  await button(page, "Giv alle en plads").click();
  await saved(page);
  const check = async () => {
    const sizes = await page
      .locator(".name b")
      .evaluateAll((names) => names.map((name) => parseFloat(getComputedStyle(name).fontSize)));
    expect(sizes).toHaveLength(24);
    expect(Math.min(...sizes)).toBeGreaterThan(10.5);
    const { tooWide, scrolls } = await page.evaluate(() => {
      const { scrollWidth, clientWidth } = document.documentElement;
      const part = document.querySelector(".sideways")!;
      part.scrollLeft = 50;
      const moved = part.scrollLeft > 0;
      part.scrollLeft = 0;
      return { tooWide: scrollWidth - clientWidth, scrolls: moved };
    });
    expect(tooWide).toBe(0);
    expect(scrolls).toBe(hasTouch);
  };
  await check();
  if (hasTouch) {
    await button(page, "Vis hele rummet").click();
    await expect(seat(page, 23)).toBeInViewport({ ratio: 1 });
    await button(page, "Vis større navne").click();
    await check();
  } else {
    await expect(button(page, "Vis hele rummet")).toHaveCount(0);
  }
  await button(page, "Udgiv").click();
  const link = await page.getByRole("link", { name: "Se siden" }).getAttribute("href");
  await page.goto(link!);
  await check();
});

test("on a computer the whole room is on the screen, and choosing someone moves nothing but the bar", async ({
  page,
  hasTouch,
}) => {
  test.skip(hasTouch);
  await open(page);
  await expect(page.locator(".walls")).toBeInViewport({ ratio: 1 });
  // A table is 120 of the room's 800 centimetres, and half as deep.
  const share = await page.evaluate(() => {
    const { width, height } = document.querySelector(".top")!.getBoundingClientRect();
    return { wide: width / document.querySelector(".walls")!.clientWidth, shape: width / height };
  });
  expect(share.wide).toBeCloseTo(0.15, 2);
  expect(share.shape).toBeCloseTo(2, 1);
  const publish = button(page, "Udgiv");
  await expect(publish).toBeInViewport({ ratio: 1 });
  const stood = await publish.boundingBox();
  await seat(page, 0).click();
  await expect(button(page, "Tag af pladsen")).toBeVisible();
  expect(await publish.boundingBox()).toEqual(stood);

  // A second press on the same spot hits the same name.
  await button(page, "Tag af pladsen").click();
  const name = waiting(page).getByRole("button");
  const lay = await name.boundingBox();
  await name.click();
  await expect(name).toHaveAttribute("aria-pressed", "true");
  expect(await name.boundingBox()).toEqual(lay);
});

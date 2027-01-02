import type { Locator } from "@playwright/test";
import { classOfItsOwn } from "./made-up";
import { expect, type Page } from "./test";

/** What the tests about moving students share. */

export const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
export const again = (page: Page) => button(page, "Bland igen");
export const undo = (page: Page) => button(page, "Fortryd");
export const seat = (page: Page, place: number) => page.locator(`[data-seat="${place}"]`);
export const waiting = (page: Page) => page.getByRole("listitem");
export const saved = (page: Page) =>
  expect(page.getByRole("status").filter({ hasText: "Gemt." })).toBeVisible();
/** Who has each seat, in order. An empty text is a free one. */
export const plan = (page: Page) => page.locator("[data-seat]").allTextContents();

/** How far down the page the room is, however far it is scrolled. */
export const roomTop = (page: Page) =>
  page.locator(".walls").evaluate((room) => room.getBoundingClientRect().top + scrollY);

export const settled = (page: Page) =>
  page.evaluate(() => Promise.allSettled(document.getAnimations().map(({ finished }) => finished)));

/** A class where everyone has a seat. */
export async function open(page: Page, like = "Eksempel"): Promise<string[]> {
  await page.goto(await classOfItsOwn(like));
  await button(page, "Giv alle en plads").click();
  await saved(page);
  // A new page, where nothing has been changed yet.
  await page.reload();
  return plan(page);
}

export const swapped = (seats: string[], one: number, other: number) =>
  seats.map((name, i) => seats[i === one ? other : i === other ? one : i] ?? name);

export async function middle(place: Locator) {
  const box = (await place.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** Fingers as the browser meets them, because Playwright can only tap. */
export async function fingers(page: Page) {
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

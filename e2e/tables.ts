import { button, saved, settled } from "./seats";
import { expect, type Page } from "./test";

export const table = (page: Page, number: number) => page.locator(`[data-table="${number}"]`);
export const arrow = (page: Page, name: string) => button(page, name);
export const arrange = (page: Page) => button(page, "Ret bordene").click();
export const done = (page: Page) => button(page, "Færdig").click();

/** Where the tables are, in whole centimetres, read from the drawing and not from the app's memory. */
export async function spots(page: Page) {
  await settled(page);
  return page.locator("[data-table]").evaluateAll((tables) =>
    tables.map((each) => {
      const walls = each.closest<HTMLElement>(".walls")!;
      const { left, top } = walls.getBoundingClientRect();
      const box = each.getBoundingClientRect();
      const scale = 800 / walls.clientWidth;
      return {
        x: Math.round((box.left + box.width / 2 - left - walls.clientLeft) * scale),
        y: Math.round((box.top + box.height / 2 - top - walls.clientTop) * scale),
      };
    }),
  );
}
export type Spots = Awaited<ReturnType<typeof spots>>;

/** The drawing is measured in pixels, so a centimetre or two may be lost on the way. */
export function expectSpots(found: Spots, wanted: Spots) {
  expect(found).toHaveLength(wanted.length);
  found.forEach(({ x, y }, i) => {
    expect(Math.abs(x - wanted[i]!.x), `table ${i + 1}, x`).toBeLessThanOrEqual(2);
    expect(Math.abs(y - wanted[i]!.y), `table ${i + 1}, y`).toBeLessThanOrEqual(2);
  });
}

export function expectNoOverlap(found: Spots) {
  for (const [i, one] of found.entries()) {
    expect(one.x).toBeGreaterThanOrEqual(58);
    expect(one.x).toBeLessThanOrEqual(742);
    expect(one.y).toBeGreaterThanOrEqual(50);
    expect(one.y).toBeLessThanOrEqual(750);
    for (const other of found.slice(i + 1)) {
      const isApart = Math.abs(one.x - other.x) >= 117 || Math.abs(one.y - other.y) >= 102;
      expect(isApart, JSON.stringify([one, other])).toBe(true);
    }
  }
}

export const movesSaved = (page: Page) =>
  page.waitForResponse((answer) => answer.url().endsWith("/move-table") && answer.ok());

export async function seatEveryone(page: Page, address: string) {
  await page.goto(address);
  await button(page, "Giv alle en plads").click();
  await saved(page);
}

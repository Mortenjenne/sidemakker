import { randomInt } from "node:crypto";
import { expect, type Locator, type Page, test as base } from "@playwright/test";

/**
 * Every test comes from an address of its own. Otherwise the wrong codes in all of them together
 * would look like one person guessing, and be slowed down.
 */
export const test = base.extend({
  // Playwright reads what a fixture needs from this pattern, also when it needs nothing.
  // oxlint-disable-next-line no-empty-pattern
  extraHTTPHeaders: async ({}, use) => {
    const address = [10, randomInt(256), randomInt(256), randomInt(256)].join(".");
    await use({ "x-forwarded-for": address });
  },
});

/**
 * Waits until the page of a class listens. Playwright waits for a button before it clicks, but not
 * before it presses a key, and on a slow machine that key is lost. So use this after opening a page,
 * when the first thing to happen is a key.
 */
export async function isListening(page: Page): Promise<void> {
  await expect(page.getByRole("button", { name: /^Mere om / })).toBeEnabled();
}

export { expect, type Locator, type Page };

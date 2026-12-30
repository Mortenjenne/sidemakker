import { randomInt } from "node:crypto";
import { test as base } from "@playwright/test";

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

export { expect, type Page } from "@playwright/test";

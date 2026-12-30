import { expect, test } from "vitest";
import { textWidth } from "./text-width";

test("wide letters count for more than narrow ones", () => {
  expect(textWidth("Mimmi")).toBeGreaterThan(textWidth("Tilli"));
  expect(textWidth("Åse")).toBeGreaterThan(textWidth("åse"));
});

test("a longer name is wider", () => {
  expect(textWidth("Anne-Sophie")).toBeGreaterThan(textWidth("Anne"));
  expect(textWidth("")).toBe(0);
});

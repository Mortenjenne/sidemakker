import { expect, test } from "vitest";
import { textWidth, widthOnTwoLines } from "./text-width";

test("wide letters count for more than narrow ones", () => {
  expect(textWidth("Mimmi")).toBeGreaterThan(textWidth("Tilli"));
  expect(textWidth("Åse")).toBeGreaterThan(textWidth("åse"));
});

test("a longer name is wider", () => {
  expect(textWidth("Anne-Sophie")).toBeGreaterThan(textWidth("Anne"));
  expect(textWidth("")).toBe(0);
});

test("a name on two lines is broken once, where it gets narrowest", () => {
  expect(widthOnTwoLines("Anne-Sophie")).toBe(textWidth("Sophie"));
  expect(widthOnTwoLines("Charlotte M")).toBe(textWidth("Charlotte"));
  expect(widthOnTwoLines("Anne-Sophie K")).toBe(textWidth("Sophie K"));
  expect(widthOnTwoLines("Christoffer")).toBe(textWidth("Christoffer"));
});

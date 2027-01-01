import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { Recent } from "./recent";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

test("a whole class with the same plan shares one page, and another plan gets its own", () => {
  const draw = vi.fn((plan: string) => `<p>${plan}</p>`);
  const pages = new Recent(draw);
  for (let student = 0; student < 30; student++) expect(pages.get("Alma")).toBe("<p>Alma</p>");
  expect(draw).toHaveBeenCalledTimes(1);
  expect(pages.get("Bo")).toBe("<p>Bo</p>");
  expect(pages.get("Alma")).toBe("<p>Alma</p>");
  expect(draw).toHaveBeenCalledTimes(2);
});

test("names are forgotten after a minute, also when the page is opened all the time", () => {
  const draw = vi.fn((plan: string) => plan);
  const pages = new Recent(draw);
  pages.get("Alma");
  vi.advanceTimersByTime(59_000);
  pages.get("Alma");
  expect(draw).toHaveBeenCalledTimes(1);
  expect(pages.size).toBe(1);
  vi.advanceTimersByTime(1_000);
  expect(pages.size).toBe(0);
  pages.get("Alma");
  expect(draw).toHaveBeenCalledTimes(2);
});

test("only a few are kept, so they can't fill up the memory", () => {
  const pages = new Recent((plan: string) => plan);
  for (let plan = 0; plan < 500; plan++) expect(pages.get(`plan ${plan}`)).toBe(`plan ${plan}`);
  expect(pages.size).toBe(50);
  vi.advanceTimersByTime(60_000);
  expect(pages.size).toBe(0);
});

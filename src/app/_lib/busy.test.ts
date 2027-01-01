import { expect, test, vi } from "vitest";
import { findPlan } from "./find-plan";
import { GET } from "../plan/[code]/route";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("../../server/published-plan", () => ({ findPublishedPlan: async () => "busy" }));

test("someone who is turned away is asked to wait, not told that the code is wrong", async () => {
  const page = await GET(new Request("http://localhost/plan/ABCD2345"), {
    params: Promise.resolve({ code: "ABCD2345" }),
  });
  expect(page.status).toBe(429);
  expect(await page.text()).toContain("Vent et øjeblik");

  const form = new FormData();
  form.set("code", "abcd2345");
  expect(await findPlan(null, form)).toEqual({ typed: "abcd2345", problem: "busy" });
});

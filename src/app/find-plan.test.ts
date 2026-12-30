import { expect, test, vi } from "vitest";
import { findPlan } from "./find-plan";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));

function formWith(code: string | File) {
  const form = new FormData();
  form.set("code", code);
  return form;
}

test("only the start of a very long text is sent back", async () => {
  const answer = await findPlan(null, formWith("a".repeat(100_000)));
  expect(answer).toEqual({ typed: "a".repeat(40), problem: "unknown" });
});

test("anything but a form with text counts as an empty box", async () => {
  const empty = { typed: "", problem: "empty" };
  expect(await findPlan(null, formWith(new File(["abcd2345"], "code.txt")))).toEqual(empty);
  expect(await findPlan(null, new FormData())).toEqual(empty);
  expect(await findPlan(null, undefined)).toEqual(empty);
  expect(await findPlan(null, { code: "abcd2345" })).toEqual(empty);
});

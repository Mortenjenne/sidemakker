import { expect, test, vi } from "vitest";
import { logFailure } from "./log";

test("the log says what failed and the kind of error, but never quotes the database", () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const error = Object.assign(new Error("duplicate key: ABCD2345"), {
    code: "23505",
    detail: "Key (code)=(ABCD2345) already exists, for Alma.",
  });
  logFailure("Publishing", error);
  logFailure("Publishing", "ABCD2345");
  logFailure("Publishing", Object.assign(new Error("x"), { code: "Alma\nBo" }));
  expect(log.mock.calls).toEqual([
    ["Publishing failed (23505)"],
    ["Publishing failed (unknown)"],
    ["Publishing failed (AlmaBo)"],
  ]);
  log.mockRestore();
});

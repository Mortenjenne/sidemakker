import { expect, test } from "vitest";
import { listByStudent } from "./list-rules";

test("the rules of one student stand together, whichever kind they are", () => {
  const rules = listByStudent({
    apart: [
      ["bo", "ida"],
      ["alma", "noah"],
      ["noah", "bo"],
    ],
    together: [["noah", "liv"]],
  });
  expect(rules.map(({ pair }) => pair.join(" "))).toEqual([
    "alma noah",
    "noah bo",
    "noah liv",
    "bo ida",
  ]);
});

import { expect, test } from "vitest";
import {
  brokenRules,
  followsRules,
  neighbours,
  ruleProblem,
  splitPairs,
  type Rules,
} from "./pairs";

test("neighbours share a table, and an empty seat is nobody", () => {
  expect(neighbours(["a", "b", "c", null, null, null, "d", "e"])).toEqual([
    ["a", "b"],
    ["d", "e"],
  ]);
});

test("finds broken rules no matter who is named first", () => {
  const seats = ["a", "b", "c", "d"];
  expect(
    brokenRules(seats, [
      ["b", "a"],
      ["b", "c"],
    ]),
  ).toEqual([["b", "a"]]);
  expect(
    splitPairs(seats, [
      ["b", "a"],
      ["b", "c"],
    ]),
  ).toEqual([["b", "c"]]);
});

test("a new rule is refused when it contradicts the others", () => {
  const rules: Rules = { apart: [["a", "b"]], together: [["c", "d"]] };
  expect(ruleProblem("together", ["a", "e"], rules)).toBe(null);
  expect(ruleProblem("apart", ["a", "e"], rules)).toBe(null);
  expect(ruleProblem("apart", ["a", "a"], rules)).toBe("same");
  expect(ruleProblem("apart", ["b", "a"], rules)).toBe("exists");
  expect(ruleProblem("together", ["b", "a"], rules)).toBe("opposite");
  expect(ruleProblem("apart", ["d", "c"], rules)).toBe("opposite");
  expect(ruleProblem("together", ["e", "c"], rules)).toBe("partner");
});

test("a plan breaks a rule only when both have a seat", () => {
  const rules: Rules = { apart: [["a", "b"]], together: [["c", "d"]] };
  expect(followsRules(["a", "c", "b", null], rules)).toBe(true);
  expect(followsRules(["a", null, "d", "c"], rules)).toBe(true);
  expect(followsRules([null, null], rules)).toBe(true);
  expect(followsRules(["b", "a", null, null], rules)).toBe(false);
  expect(followsRules(["a", "c", "b", "d"], rules)).toBe(false);
});

import { expect, test } from "vitest";
import { withRulesOf } from "./removed";

const gone = (id: string, apart: string[] = [], together: string[] = []) => ({
  student: { id, name: id },
  place: null,
  isLocked: false,
  apart,
  together,
});

test("the last of two who were removed remembers the rule between them too", () => {
  const earlier = [gone("bo", ["clara"]), gone("ida", [], ["clara"]), gone("liv", ["bo"])];
  expect(withRulesOf(earlier, gone("clara", ["alma"]))).toEqual(
    gone("clara", ["alma", "bo"], ["ida"]),
  );
});

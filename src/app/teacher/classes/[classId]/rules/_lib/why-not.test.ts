import { expect, test } from "vitest";
import type { Rules } from "../../../../../../seating/pairs";
import { namesIn, whyNot } from "./why-not";

const nameOf = (id: string) => ({ a: "Åse", b: "Bo", c: "Clara", d: "Dagny" })[id] ?? "";
const rules: Rules = { apart: [["a", "b"]], together: [["d", "c"]] };

test("names come in the order of the class list, also when it ends with Å", () => {
  expect(namesIn(["a", "b"], nameOf)).toEqual(["Bo", "Åse"]);
  expect(namesIn(["b", "a"], nameOf)).toEqual(["Bo", "Åse"]);
});

const why = (kind: keyof Rules, one: string, other: string) =>
  whyNot({ kind, pair: [one, other] }, rules, nameOf);

test("says why there is no room for a rule, and who is in the way", () => {
  expect(why("apart", "b", "c")).toBe(null);
  expect(why("apart", "b", "a")).toBe("Den regel er der allerede.");
  expect(why("together", "a", "b")).toContain("Bo og Åse skal sidde hver for sig.");
  expect(why("apart", "c", "d")).toContain("Clara og Dagny skal sidde sammen.");
  for (const answer of [why("together", "a", "c"), why("together", "c", "a")]) {
    expect(answer).toContain("Clara skal allerede sidde sammen med Dagny");
  }
  expect(why("together", "d", "b")).toContain("Dagny skal allerede sidde sammen med Clara");
});

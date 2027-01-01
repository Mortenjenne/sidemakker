import { expect, test } from "vitest";
import { whatIsWrong } from "./one-name";

const wrong = (name: string, others: string[], kept: string[] = []) =>
  whatIsWrong(name, others, new Set(kept));

test("a name that nobody else has is fine", () => {
  expect(wrong("Clara", ["Alma", "Bo"])).toBeNull();
  expect(wrong("Emma S", ["Emma K", "Bo"])).toBeNull();
});

test("a name that is in the class already needs a letter, however it is written", () => {
  expect(wrong("Emma", ["Emma"])).toMatchObject({ kind: "alike" });
  expect(wrong("emma", ["Emma"])).toMatchObject({ kind: "alike" });
  expect(wrong("Emma", ["Emma K"])).toMatchObject({ kind: "alike" });
  expect(wrong("Emma k", ["Emma K"])).toMatchObject({ kind: "alike" });
});

test("when only the new one has a letter, the other one is pointed out", () => {
  expect(wrong("Emma S", ["Bo", "Emma"])).toEqual({ kind: "other alike", name: "Emma" });
  expect(wrong("Anne Sofie B", ["Anne Sofie"])).toEqual({
    kind: "other alike",
    name: "Anne Sofie",
  });
});

test("what is wrong with the others already is not blamed on the new name", () => {
  expect(wrong("Clara", ["Emma", "Emma K", "Alma Berg", "A".repeat(41)])).toBeNull();
});

test("a full name is asked about, until the teacher says that it is a first name", () => {
  expect(wrong("Alma Berg", ["Bo"])).toMatchObject({ kind: "full name", suggestion: "Alma B" });
  expect(wrong("Alma Berg", ["Bo"], ["Alma Berg"])).toBeNull();
  expect(wrong("A".repeat(41), [])).toMatchObject({ kind: "too long" });
});

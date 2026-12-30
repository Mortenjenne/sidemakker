import { expect, test } from "vitest";
import { readClassCode } from "./class-code";

test("upper case, lower case and spaces all give the same code", () => {
  for (const typed of [
    "ABCD2345",
    "abcd2345",
    " abcd 2345 ",
    "a b c d 2 3 4 5",
    "abcd-2345",
    "abcd–2345",
  ]) {
    expect(readClassCode(typed)).toBe("ABCD2345");
  }
});

test("invisible spaces from a copied message don't matter", () => {
  expect(readClassCode("abcd\u00a02345\u200b\n")).toBe("ABCD2345");
});

test("a box with nothing in it gives no code", () => {
  for (const typed of ["", "   ", " - ", null, undefined]) {
    expect(readClassCode(typed)).toBe("");
  }
});

test("anything that isn't text gives no code", () => {
  expect(readClassCode(new File(["ABCD2345"], "code.txt"))).toBe("");
  expect(readClassCode(["ABCD2345"])).toBe("");
});

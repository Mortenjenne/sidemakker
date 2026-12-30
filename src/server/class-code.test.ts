import { expect, test } from "vitest";
import { isClassCode, newClassCode, readClassCode } from "./class-code";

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

test("a new code is one that could be typed back, and no two are the same", () => {
  const codes = Array.from({ length: 2000 }, newClassCode);
  expect(new Set(codes).size).toBe(2000);
  for (const code of codes) {
    expect(isClassCode(code)).toBe(true);
    expect(readClassCode(code.toLowerCase())).toBe(code);
  }
  // All 28 letters and digits are used, which gives about 380 billion codes.
  expect(new Set(codes.join("")).size).toBe(28);
});

test("something that can't be a code is recognised without asking the database", () => {
  for (const typed of ["", "ABCD234", "ABCD23456", "ABCD234O", "ABCD-234", "ÆØÅÆØÅÆØ"]) {
    expect(isClassCode(typed)).toBe(false);
  }
});

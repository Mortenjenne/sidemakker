import { expect, test } from "vitest";
import {
  findNames,
  hasColumns,
  isCleanName,
  isSameClassName,
  joinColumns,
  linesIn,
  questionsAbout,
  readClassName,
  replaceName,
} from "./names";

const read = (text: string) => findNames(text).map(({ name }) => name);

test.each([
  ["lines", "Alma\nBo\nClara"],
  ["lines from Windows, with empty ones between", "\r\nAlma\r\n\r\nBo\r\n  \r\nClara\r\n"],
  ["commas", "Alma, Bo,Clara,"],
  ["tabs", "Alma\tBo\tClara"],
  ["semicolons", "Alma; Bo; Clara"],
  ["numbers in front", "1. Alma\n2) Bo\n 3 Clara"],
  ["numbers in a column of their own", "1\tAlma\n2\tBo\n3\tClara"],
  ["a list from a mail", "- Alma\n• Bo\n* Clara."],
  ["quotes from a spreadsheet", '"Alma"\n"Bo"\n"Clara"'],
  ["letters that can't be seen", "\uFEFFAl\u00ADma\n\u200BBo\u200F\n\u2066Clara\u2069"],
  ["hard spaces", "\u00A0Alma\u00A0\nBo\u2003\nClara"],
  ["mail addresses", "Alma <alma@example.com>\nBo\nClara <c@example.com>"],
])("reads names separated by %s", (_, text) => {
  expect(read(text)).toEqual(["Alma", "Bo", "Clara"]);
});

test("names keep their own letters, hyphens and spaces", () => {
  expect(
    read("Øyvind\nA\u030Ase\nÆgir\nAnne-Sophie\nAnne   Sofie\nD'Arcy\nEmma (K)\nEmma S."),
  ).toEqual(["Øyvind", "Åse", "Ægir", "Anne-Sophie", "Anne Sofie", "D'Arcy", "Emma K", "Emma S"]);
});

test("nothing that looks like a name gives no names", () => {
  for (const text of ["", " \n\t , ;", "1\n2\n3", "\u200B", "- - -"])
    expect(read(text)).toEqual([]);
});

test("a name is replaced where it stands, and the rest of the text is left alone", () => {
  expect(replaceName("1. Alma\n\n2. Emma\n3. Emma", 2, "Emma K")).toBe(
    "1. Alma\n\n2. Emma\nEmma K",
  );
  expect(replaceName("Alma Berg, Bo", 0, "Alma B")).toBe("Alma B, Bo");
});

const ask = (names: string[], kept: string[] = []) => questionsAbout(names, new Set(kept));

const suggested = (name: string) =>
  ask([name]).map((question) => [question.kind, question.suggestion]);
/** The places of those that need a letter. */
const alike = (names: string[]) =>
  ask(names, names).map(({ kind, place }) => (kind === "alike" ? place : kind));

test("what looks like a full name is questioned, with the first name and a letter instead", () => {
  expect(suggested("Alma Berg")).toEqual([["full name", "Alma B"]]);
  expect(suggested("Alma Liv ørsted")).toEqual([["full name", "Alma Ø"]]);
  expect(suggested("Anne Sofie K")).toEqual([["full name", "Anne K"]]);
  expect(suggested("Alma 12")).toEqual([["full name", "Alma"]]);
  for (const name of ["Alma", "Emma K", "Anne-Sophie"]) expect(ask([name])).toEqual([]);
});

test("the teacher decides that several words are a first name", () => {
  expect(ask(["Anne Sofie", "Bo"], ["Anne Sofie"])).toEqual([]);
});

test("two alike need a letter each, and it says which ones", () => {
  expect(alike(["Emma", "Bo", "emma"])).toEqual([0, 2]);
  expect(alike(["Emma K", "Emma K"])).toEqual([0, 1]);
  // One letter isn't enough: the other one could still be either of them.
  expect(alike(["Emma", "Emma K"])).toEqual([0]);
  expect(alike(["Emma K", "Emma S"])).toEqual([]);
  expect(alike(["Anne Sofie", "Anne Sofie"])).toEqual([0, 1]);
});

test("a name that is too long to be stored is questioned", () => {
  expect(ask(["A".repeat(40)])).toEqual([]);
  expect(ask(["A".repeat(41)]).map(({ kind }) => kind)).toEqual(["too long"]);
});

test("only a name that has been read already is clean", () => {
  for (const name of ["Alma", "Anne Sofie", "Emma K"]) expect(isCleanName(name), name).toBe(true);
  for (const name of ["", " Alma", "1. Alma", "Alma\nBo", "Al\u200Bma"]) {
    expect(isCleanName(name), name).toBe(false);
  }
});

test("the name of a class may start with a number, but never hides a letter", () => {
  expect(readClassName(" 8.\u00A0B\u200B\n")).toBe("8. B");
  expect(readClassName(" \u200B ")).toBe("");
});

test("a class is known by its whole name, however the capitals and spaces are written", () => {
  for (const typed of ["8. Ærø", " 8.  ærø ", "8. ÆRØ"]) {
    expect(isSameClassName(typed, "8. Ærø"), typed).toBe(true);
  }
  for (const typed of ["", " ", "8.", "8. Ær", "8. Ærø B", "8 Ærø"]) {
    expect(isSameClassName(typed, "8. Ærø"), typed).toBe(false);
  }
});

test("punctuation in the middle can't hide that two are alike", () => {
  expect(read("Emma. K\nEmma.")).toEqual(["Emma K", "Emma"]);
  expect(read("D’Arcy, D'Arcy, Anne\u2011Sophie, Anne-Sophie, Alma\u034F, \u3164")).toEqual([
    "D'Arcy",
    "D'Arcy",
    "Anne-Sophie",
    "Anne-Sophie",
    "Alma",
  ]);
});

test("the last two in a sentence are two students", () => {
  expect(read("Alma, Bo og Clara")).toEqual(["Alma", "Bo", "Clara"]);
  expect(read("Bo & Ogden")).toEqual(["Bo", "Ogden"]);
});

test("a first name of several words stays one when it gets its letter", () => {
  expect(ask(["Anne Sofie K", "Anne Sofie S"], ["Anne Sofie"])).toEqual([]);
});

const columns = (text: string, listed: string[] = []) => hasColumns(text, new Set(listed));

test("first names and surnames in columns of their own are noticed", () => {
  expect(columns("Alma\tBerg\nNoah\tLind")).toBe(true);
  expect(columns("1\tAlma\tBerg\n2\tNoah\tLind\n3\tBo")).toBe(true);
  expect(columns("Berg, Alma\nLind, Noah")).toBe(true);
  expect(columns("1\tAlma\n2\tNoah")).toBe(false);
  expect(columns("Alma\tNoah\tBo")).toBe(false);
  expect(columns("Alma\nNoah\nBo, Ida")).toBe(false);
  // The teacher has said that these lines are only first names.
  expect(columns("Alma, Bo\nIda, Noah", linesIn("Alma, Bo\nIda, Noah"))).toBe(false);
});

test("the columns of a line become one name, which can then be questioned", () => {
  expect(joinColumns("1\tAlma\tBerg\n\n2\tNoah\tLind")).toBe("Alma Berg\nNoah Lind");
});

test("odd text that is very long is read at once", () => {
  const start = performance.now();
  for (const odd of ["!", " ", "\u200B", "a ", ". "]) read(`a${odd.repeat(80_000)}a!`);
  expect(performance.now() - start).toBeLessThan(1500);
});

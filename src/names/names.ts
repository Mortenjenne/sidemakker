/** The database keeps no longer names than this. */
export const LONGEST_NAME = 40;
/** Far more than a class. A longer list is something else that was pasted by mistake. */
export const MOST_STUDENTS = 100;

/** A name, and where in the text it stands. */
export type FoundName = { name: string; start: number; end: number };

const LINE_ENDS = /[\n\r\v\f\u0085\u2028\u2029]+/;
/** What stands between two names. Lists are copied from many places, also from a sentence. */
const BETWEEN = /[\n\r\t,;\v\f\u0085\u2028\u2029]+|\s(?:og|&)\s/gi;

/** Takes away what can't be seen, and writes the rest in one way only. */
const visible = (text: string) =>
  text
    .replace(/[^\P{C}\n\r\t\v\f]|\p{DI}/gu, "")
    .replace(/[‘’´`]/g, "'")
    .replace(/[\u2010\u2011\u2212]/g, "-")
    .normalize("NFC");

const wordsIn = (text: string) => text.split(/\s+/).filter(Boolean);

/** A word without the dots and the like after it. Empty if there is nothing else. */
const withoutEnding = (word: string) => /^.*[\p{L}\p{M}\p{N}]/su.exec(word)?.[0] ?? "";

/** The name in a piece of a list, without its number, dots, quotes and mail address. */
function cleaned(piece: string): string {
  return wordsIn(visible(piece).replace(/["“”„»«<>()[\]{}]/g, " "))
    .filter((word) => !word.includes("@"))
    .map(withoutEnding)
    .filter(Boolean)
    .join(" ")
    .replace(/^[^\p{L}]+/u, "");
}

/** The names in what the teacher has written or pasted, in that order. */
export function findNames(text: string): FoundName[] {
  const found: FoundName[] = [];
  const add = (start: number, end: number) => {
    const piece = text.slice(start, end);
    const name = cleaned(piece);
    if (name) found.push({ name, start, end: start + piece.trimEnd().length });
  };
  let start = 0;
  for (const { 0: between, index } of text.matchAll(BETWEEN)) {
    add(start, index);
    start = index + between.length;
  }
  add(start, text.length);
  return found;
}

const namesIn = (text: string) => findNames(text).map(({ name }) => name);

/** The lines with something on them. */
export const linesIn = (text: string) => text.split(LINE_ENDS).filter((line) => line.trim());

/**
 * True if most lines hold two to four names, as when first names and surnames are copied from columns
 * of their own. `listed` are lines that the teacher has said hold nothing but first names.
 */
export function hasColumns(text: string, listed: ReadonlySet<string>): boolean {
  const lines = linesIn(text).filter((line) => !listed.has(line));
  const inColumns = lines.filter((line) => {
    const { length } = findNames(line);
    return length >= 2 && length <= 4;
  });
  return inColumns.length >= 2 && inColumns.length > lines.length / 2;
}

/** The same list with one name on each line, made of all its columns. */
export const joinColumns = (text: string) =>
  linesIn(text)
    .map((line) => namesIn(line).join(" "))
    .filter(Boolean)
    .join("\n");

/** The same text with another name in that place. */
export function replaceName(text: string, place: number, name: string): string {
  const found = findNames(text)[place];
  if (!found) return text;
  const before = text.slice(0, found.start);
  const space = /^\s*/.exec(text.slice(found.start, found.end))![0];
  return before + space + name + text.slice(found.end);
}

/** True for a name that is exactly as it would be read from a list. */
export const isCleanName = (name: string) => findNames(name)[0]?.name === name;

/** The name of a class, which can also begin with a number. Empty if nothing in it can be seen. */
export const readClassName = (text: string) => wordsIn(visible(text)).join(" ");

/** A name that needs a look. Only "full name" is up to the teacher, the others must be changed. */
export type Question = {
  place: number;
  name: string;
  kind: "full name" | "too long" | "alike";
  /** What to call the student instead. */
  suggestion?: string;
};

const isLetter = (word: string | undefined) => word !== undefined && /^\p{L}\p{M}*$/u.test(word);

/** The words of a name, without the letter that tells two students apart. */
function withoutLetter(name: string): string[] {
  const words = name.split(" ");
  return words.length > 1 && isLetter(words.at(-1)) ? words.slice(0, -1) : words;
}

/** Two names are alike however they are written. */
const key = (name: string) => name.toLocaleLowerCase("da");

/** True if the teacher wrote the name of that class. Capital letters make no difference. */
export const isSameClassName = (typed: string, name: string) =>
  key(readClassName(typed)) === key(readClassName(name));

/** True if `other` is the same name as `name` without the letter at the end, if it has one. */
export const isSameWithoutLetter = (name: string, other: string) =>
  key(withoutLetter(name).join(" ")) === key(other);

function firstNameWithLetter(name: string): string {
  const [first = "", ...rest] = name.split(" ");
  const last = rest.findLast((word) => /^\p{L}/u.test(word));
  return last ? `${first} ${[...last][0]!.toLocaleUpperCase("da")}` : first;
}

/**
 * The names that need a look, each with one question at a time. `kept` are names of several words
 * that the teacher has said are first names, also when they get a letter.
 */
export function questionsAbout(names: string[], kept: ReadonlySet<string>): Question[] {
  const times = new Map<string, number>();
  const withLetter = new Set<string>();
  for (const name of names) {
    times.set(key(name), (times.get(key(name)) ?? 0) + 1);
    const plain = key(withoutLetter(name).join(" "));
    if (plain !== key(name)) withLetter.add(plain);
  }
  return names.flatMap((name, place): Question[] => {
    const firstName = withoutLetter(name);
    const isKept = kept.has(name) || kept.has(firstName.join(" "));
    if (firstName.length > 1 && !isKept) {
      return [{ place, name, kind: "full name", suggestion: firstNameWithLetter(name) }];
    }
    if ([...name].length > LONGEST_NAME) return [{ place, name, kind: "too long" }];
    const isAlike = times.get(key(name))! > 1 || withLetter.has(key(name));
    return isAlike ? [{ place, name, kind: "alike" }] : [];
  });
}

const danish = new Intl.Collator("da");

/** The order of a class list. */
export const byStudentName = (a: { name: string }, b: { name: string }) =>
  danish.compare(a.name, b.name);

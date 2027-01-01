/** The database keeps no longer names than this. */
export const LONGEST_NAME = 40;
/** Far more than a class. A longer list is something else that was pasted by mistake. */
export const MOST_STUDENTS = 100;

/** A name, and where in the text it stands. */
export type FoundName = { name: string; start: number; end: number };

/** What stands between two names. Lists are copied from many places. */
const PIECES = /[^\n\r\t,;\v\f\u0085\u2028\u2029]+/g;

/** Takes away letters that can't be seen, and writes the rest in one way only. */
const visible = (text: string) => text.replace(/[^\P{C}\n\r\t\v\f]/gu, "").normalize("NFC");

const wordsIn = (text: string) => text.split(/\s+/).filter(Boolean);

/** The name in a piece of a list, without its number, dots, quotes and mail address. */
function cleaned(piece: string): string {
  return wordsIn(visible(piece).replace(/["“”„»«<>()[\]{}]/g, " "))
    .filter((word) => !word.includes("@"))
    .join(" ")
    .replace(/^[^\p{L}]+/u, "")
    .replace(/[^\p{L}\p{M}\p{N}]+$/u, "");
}

/** The names in what the teacher has written or pasted, in that order. */
export function findNames(text: string): FoundName[] {
  return [...text.matchAll(PIECES)].flatMap(({ 0: piece, index: start }) => {
    const name = cleaned(piece);
    return name ? [{ name, start, end: start + piece.trimEnd().length }] : [];
  });
}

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

function firstNameWithLetter(name: string): string {
  const [first = "", ...rest] = name.split(" ");
  const last = rest.findLast((word) => /^\p{L}/u.test(word));
  return last ? `${first} ${[...last][0]!.toLocaleUpperCase("da")}` : first;
}

/**
 * The names that need a look, each with one question at a time. `kept` are names of several words
 * that the teacher has said are first names.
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
    if (withoutLetter(name).length > 1 && !kept.has(name)) {
      return [{ place, name, kind: "full name", suggestion: firstNameWithLetter(name) }];
    }
    if ([...name].length > LONGEST_NAME) return [{ place, name, kind: "too long" }];
    const isAlike = times.get(key(name))! > 1 || withLetter.has(key(name));
    return isAlike ? [{ place, name, kind: "alike" }] : [];
  });
}

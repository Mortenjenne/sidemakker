import { key, questionsAbout, withoutLetter, type Question } from "./names";

/** Why a student can't have a name yet. */
export type WrongName =
  | Question
  /** The name itself is fine, but this other student needs a letter now. */
  | { kind: "other alike"; name: string };

/**
 * What is wrong with a name for one student, when these are the others in the class. Null if nothing
 * is. `kept` are names of several words that the teacher has said are first names.
 */
export function whatIsWrong(
  name: string,
  others: readonly string[],
  kept: ReadonlySet<string>,
): WrongName | null {
  // The teacher has answered for the others already.
  const questions = questionsAbout([name, ...others], new Set([...kept, ...others]));
  const own = questions.find(({ place }) => place === 0);
  if (own) return own;
  const plain = key(withoutLetter(name).join(" "));
  const other = questions.find(
    (question) => question.kind === "alike" && key(question.name) === plain,
  );
  return other ? { kind: "other alike", name: other.name } : null;
}

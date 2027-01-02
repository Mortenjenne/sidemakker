import { byStudentName } from "../../../../../../names/names";
import {
  type Pair,
  ruleProblem,
  type Rules,
  type StudentId,
} from "../../../../../../seating/pairs";
import type { Rule } from "../../../../../../server/rules";
import { teacherTexts } from "../../../../../../texts/teacher";

const texts = teacherTexts.rules;

type NameOf = (student: StudentId) => string;

/** The names in a rule in the order of the class list, so a rule reads the same everywhere. */
export function namesIn([one, other]: Pair, nameOf: NameOf): readonly [string, string] {
  const names = [nameOf(one), nameOf(other)] as const;
  return byStudentName({ name: names[0] }, { name: names[1] }) > 0 ? [names[1], names[0]] : names;
}

/** Why there is no room for a rule next to the others, or null if there is. */
export function whyNot({ kind, pair }: Rule, rules: Rules, nameOf: NameOf): string | null {
  const problem = ruleProblem(kind, pair, rules);
  if (problem === null) return null;
  if (problem === "same") return texts.chooseTwo;
  if (problem === "exists") return texts.exists;
  if (problem === "opposite") {
    const opposite = kind === "apart" ? "together" : "apart";
    return texts.opposite(texts.sentence[opposite](...namesIn(pair, nameOf)));
  }
  const mateOf = (id: StudentId) =>
    rules.together.find((couple) => couple.includes(id))?.find((mate) => mate !== id);
  const taken = pair.find(mateOf)!;
  return texts.partner(nameOf(taken), nameOf(mateOf(taken)!));
}

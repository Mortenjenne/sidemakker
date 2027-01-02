import { KINDS, type Rules, type StudentId } from "../../../../../seating/pairs";
import type { Rule } from "../../../../../server/rules";

export const listRules = (rules: Rules): Rule[] =>
  KINDS.flatMap((kind) => rules[kind].map((pair): Rule => ({ kind, pair })));

/** All the rules of the student with the most rules, then those that are left of the next. */
export function listByStudent(rules: Rules): Rule[] {
  const count = new Map<StudentId, number>();
  const all = listRules(rules);
  for (const student of all.flatMap(({ pair }) => pair)) {
    count.set(student, (count.get(student) ?? 0) + 1);
  }
  const busiest = [...count].toSorted(([, one], [, other]) => other - one);
  const placeOf = ({ pair }: Rule) => busiest.findIndex(([student]) => pair.includes(student));
  return all.toSorted((one, other) => placeOf(one) - placeOf(other));
}

import { useRef, useState } from "react";
import { toast } from "sonner";
import { type Pair, PairSet, type Rules, type StudentId } from "../../../../../seating/pairs";
import type { Student } from "../../../../../server/planner";
import type { Rule, RuleRefusal } from "../../../../../server/rules";
import { teacherTexts } from "../../../../../texts/teacher";
import { ADD_RULE, REMOVE_RULE } from "../../../_lib/addresses";
import { askServer } from "../../../_lib/ask-server";
import { whyNot } from "./why-not";

const texts = teacherTexts.rules;

/** Each message takes the place of the one before, or they would cover the list on a phone. */
const ONE_MESSAGE = { id: "rule" };
export const tellInCorner = (problem: string): void => void toast.error(problem, ONE_MESSAGE);

/** The rules for a class, and what the teacher can do with them. Each change is saved at once. */
export function useRules(classId: number, students: Student[], atFirst: Rules) {
  const [rules, setRules] = useState(atFirst);
  const leaving = useRef(new Set<Pair>());

  const names = new Map(students.map(({ id, name }) => [id, name]));
  const nameOf = (id: StudentId) => names.get(id) ?? "";
  const change = (kind: Rule["kind"], work: (pairs: readonly Pair[]) => Pair[]) =>
    setRules((before) => ({ ...before, [kind]: work(before[kind]) }));

  /** Gives what is wrong, or null when it is done. */
  async function add(rule: Rule): Promise<string | null> {
    const problem = whyNot(rule, rules, nameOf);
    if (problem) return problem;
    const answer = await askServer<true | RuleRefusal>(ADD_RULE, { classId, ...rule });
    if (answer === "no answer") return texts.noAnswer;
    // The rules on the screen had room for it, so they are older than those on the server.
    if (answer !== true) return texts.changed;
    change(rule.kind, (pairs) => [...pairs, rule.pair]);
    toast.success(texts.added, ONE_MESSAGE);
    return null;
  }

  /** True when the rule is gone. `tell` is told what went wrong. */
  async function remove(rule: Rule, tell = tellInCorner): Promise<boolean> {
    // A second press while the first is on its way.
    if (leaving.current.has(rule.pair)) return false;
    leaving.current.add(rule.pair);
    const answer = await askServer<true>(REMOVE_RULE, { classId, ...rule });
    leaving.current.delete(rule.pair);
    if (answer !== true) {
      tell(answer === null ? texts.changed : texts.noAnswer);
      return false;
    }
    const gone = new PairSet([rule.pair]);
    change(rule.kind, (pairs) => pairs.filter(([one, other]) => !gone.has(one, other)));
    toast.success(texts.removed, ONE_MESSAGE);
    return true;
  }

  return { rules, nameOf, add, remove };
}

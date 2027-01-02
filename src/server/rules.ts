import type { Sql } from "postgres";
import { type Pair, ruleProblem, type Rules, type StudentId } from "../seating/pairs";
import { lockClass } from "./classes";
import type { TeacherId } from "./login";

export type Rule = { kind: keyof Rules; pair: Pair };
export type RuleInClass = Rule & { classId: number };
export type RuleRefusal = Exclude<ReturnType<typeof ruleProblem>, "exists" | null>;

/**
 * Adds a rule, or says why it can't stand next to the others. Null if the teacher has no such class,
 * or if one of the two isn't in it. Saying it twice changes nothing more,
 * so it is safe to try again after a lost answer. The published plan isn't made old by it, because
 * the students would see the same.
 */
export function addRule(
  sql: Sql,
  teacherId: TeacherId,
  { classId, kind, pair }: RuleInClass,
): Promise<true | RuleRefusal | null> {
  return sql.begin(async (tx) => {
    // One at a time for each class, or two at once could give a student two partners.
    if (!(await lockClass(tx, teacherId, classId))) return null;
    const [one, other] = pair;
    const found = await tx<{ id: StudentId }[]>`
      select id from students where class_id = ${classId} and id in (${one}, ${other})`;
    // Compared as text, because that is how the rules below are compared.
    if (!pair.every((id) => found.some((student) => student.id === id))) return null;
    const all = await tx<{ kind: keyof Rules; one: StudentId; other: StudentId }[]>`
      select kind, one, other from rules where class_id = ${classId}`;
    const pairsOf = (wanted: keyof Rules) =>
      all.filter((rule) => rule.kind === wanted).map((rule): Pair => [rule.one, rule.other]);
    const rules = { apart: pairsOf("apart"), together: pairsOf("together") };
    const problem = ruleProblem(kind, pair, rules);
    if (problem === "exists") return true;
    if (problem) return problem;
    await tx`
      insert into rules (class_id, one, other, kind) values (
        ${classId}, least(${one}::uuid, ${other}::uuid), greatest(${one}::uuid, ${other}::uuid), ${kind}
      )`;
    return true;
  });
}

/** Also true when the rule is gone already. */
export function removeRule(
  sql: Sql,
  teacherId: TeacherId,
  { classId, kind, pair: [one, other] }: RuleInClass,
): Promise<true | null> {
  return sql.begin(async (tx) => {
    if (!(await lockClass(tx, teacherId, classId))) return null;
    await tx`
      delete from rules where class_id = ${classId} and kind = ${kind}
        and one = least(${one}::uuid, ${other}::uuid)
        and other = greatest(${one}::uuid, ${other}::uuid)`;
    return true;
  });
}

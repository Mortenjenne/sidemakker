import { arrange } from "./arrange";
import { KINDS, type Pair, type Rules, type StudentId } from "./pairs";

/**
 * A group of rules that can't be followed together, or null if all of them can. Every rule in it is
 * needed for the problem, so the rest of the group can be followed when any one of them is removed.
 * There can be another group, which is found when this one is solved. With `locked`, the seats that
 * some students keep count too, so the group can be one that is only impossible because of them.
 */
export function explain(
  students: readonly StudentId[],
  rules: Rules,
  locked: ReadonlyMap<StudentId, number> = new Map(),
): Rules | null {
  // Too few seats is another problem, and the plan tells about it.
  const tablesInUse = [...locked.values()].map((seat) => Math.floor(seat / 2) + 1);
  const tables = Math.max(Math.ceil(students.length / 2), ...tablesInUse);
  const canFollow = (some: Rules) => arrange({ students, tables, rules: some, locked }).ok;
  if (canFollow(rules)) return null;

  const ordered = busiestFirst(students, rules);
  let group = ordered;
  for (const kind of KINDS) {
    // From the end, so what is left is about few students. That is easier to understand.
    for (const rule of ordered[kind].toReversed()) {
      const without = { ...group, [kind]: group[kind].filter((other) => other !== rule) };
      if (!canFollow(without)) group = without;
    }
  }
  return group;
}

/**
 * The rules of the student with the most rules, then those that are left of the next, and so on.
 * The rules of one student are in the order of the class.
 */
function busiestFirst(students: readonly StudentId[], rules: Rules): Rules {
  const count = new Map<StudentId, number>();
  for (const student of [...rules.apart, ...rules.together].flat()) {
    count.set(student, (count.get(student) ?? 0) + 1);
  }
  const busiest = students.toSorted((a, b) => (count.get(b) ?? 0) - (count.get(a) ?? 0));
  const placeOf = (student: StudentId) => busiest.indexOf(student);
  const inOrder = (pairs: readonly Pair[]) =>
    pairs
      .map((pair) => {
        const [lead, other] = pair.toSorted((a, b) => placeOf(a) - placeOf(b));
        return { pair, lead: placeOf(lead!), other: students.indexOf(other!) };
      })
      .toSorted((a, b) => a.lead - b.lead || a.other - b.other)
      .map(({ pair }) => pair);
  return { apart: inOrder(rules.apart), together: inOrder(rules.together) };
}

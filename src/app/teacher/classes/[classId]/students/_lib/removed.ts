import type { Removed } from "../../../../../../server/students";

/**
 * A removed student with every rule they had. When two who share a rule are removed, only the first
 * one's answer holds it, so the one who comes back last has to bring it. Saying it twice is harmless.
 */
export function withRulesOf(all: Iterable<Removed>, removed: Removed): Removed {
  const { id } = removed.student;
  const others = [...all];
  const mates = (kind: "apart" | "together") => [
    ...new Set([
      ...removed[kind],
      ...others.filter((other) => other[kind].includes(id)).map(({ student }) => student.id),
    ]),
  ];
  return { ...removed, apart: mates("apart"), together: mates("together") };
}

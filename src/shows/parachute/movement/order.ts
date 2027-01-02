// Who lands when. It is made by chance for the show alone, so it can't tell how the plan was made.
import type { Plan } from "./seats";

export type Landing = {
  name: string;
  /** Its place in the plan's list, and which of its two seats. */
  table: number;
  side: number;
  /** The tables are counted in the order they land. */
  pair: number;
};

function shuffled<One>(all: readonly One[], random: () => number): One[] {
  const left = [...all];
  for (let i = left.length - 1; i > 0; i--) {
    const other = Math.floor(random() * (i + 1));
    [left[i], left[other]] = [left[other]!, left[i]!];
  }
  return left;
}

/** Everyone in the plan, two by two. A table without anyone is left out. */
export function landingOrder({ tables }: Plan, random: () => number = Math.random): Landing[] {
  const taken = tables
    .map(({ names }, table) =>
      names.flatMap((name, side) => (name === null ? [] : [{ name, table, side }])),
    )
    .filter((students) => students.length > 0);
  return shuffled(taken, random).flatMap((students, pair) =>
    shuffled(students, random).map((student) => ({ ...student, pair })),
  );
}

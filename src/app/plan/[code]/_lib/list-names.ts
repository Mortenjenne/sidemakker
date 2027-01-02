import type { PublishedPlan } from "../../../../server/published-plan";

const danish = new Intl.Collator("da");

/** Everyone in alphabetical order, with their table and who they share it with. */
export function listNames({ tables }: PublishedPlan) {
  return tables
    .flatMap(({ names: [left, right], number }, i) => [
      { name: left, table: number ?? i + 1, nextTo: right },
      { name: right, table: number ?? i + 1, nextTo: left },
    ])
    .flatMap((seat) => (seat.name === null ? [] : [{ ...seat, name: seat.name }]))
    .toSorted((a, b) => danish.compare(a.name, b.name));
}

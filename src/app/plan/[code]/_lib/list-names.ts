import type { PublishedPlan } from "../../../../server/published-plan";

const danish = new Intl.Collator("da");

/** Everyone in alphabetical order, with their table and who they share it with. */
export function listNames({ tables }: PublishedPlan) {
  return tables
    .flatMap(({ names: [left, right] }, i) => [
      { name: left, table: i + 1, nextTo: right },
      { name: right, table: i + 1, nextTo: left },
    ])
    .flatMap((seat) => (seat.name === null ? [] : [{ ...seat, name: seat.name }]))
    .toSorted((a, b) => danish.compare(a.name, b.name));
}

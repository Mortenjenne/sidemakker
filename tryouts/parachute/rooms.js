// The made-up rooms of the film's own tests, with other names in them.
import * as rooms from "film/movement/made-up-rooms";

/** A room with these names in the first seats, and nobody in the rest. */
export function planOf(room, names) {
  const { tables, ...plan } = rooms[room];
  const seated = tables.map((table, i) => ({
    ...table,
    names: [names[i * 2] ?? null, names[i * 2 + 1] ?? null],
  }));
  return { ...plan, tables: seated };
}

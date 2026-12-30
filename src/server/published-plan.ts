import type { Room, Spot } from "../room/room";

/** The whole of what a student may see: first names, tables, seats and the shape of the room. */
export type PublishedPlan = {
  room: Room;
  tables: (Spot & { names: [string | null, string | null] })[];
};

const NAMES = [
  ["Alma", "Noah"],
  ["Emma K", "Oskar"],
  ["Christoffer", "Ida"],
  ["Maja", "Valdemar"],
  ["Åse", "Emil"],
  ["Emma S", "Yusuf"],
  ["Wilhelmina", "Bo"],
  ["Freja", "Anne-Sophie"],
  ["Mohammed", "Zoe"],
  ["Laura", "Ægir"],
  ["Amina", "Sebastian"],
  ["Øyvind", "Clara"],
] as const;

const COLUMNS = [135, 400, 665];
const ROWS = [118, 312, 506, 700];

const example: PublishedPlan = {
  room: { width: 800, depth: 800 },
  tables: NAMES.map(([left, right], i) => ({
    x: COLUMNS[i % 3] ?? 0,
    y: ROWS[Math.floor(i / 3)] ?? 0,
    names: [left, right],
  })),
};

/** Until teachers can publish, one made-up plan can be opened. */
export function findPublishedPlan(code: string): PublishedPlan | null {
  return code === "EKSEMPEL" ? example : null;
}

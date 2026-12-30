import type { Room, Spot } from "../room/room";
import { squareRoom } from "../room/square-room";

/** The whole of what a student may see: first names, tables, seats and the shape of the room. */
export type PublishedPlan = {
  room: Room;
  tables: (Spot & { names: [string | null, string | null] })[];
};

const names: [string, string][] = [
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
];

const example: PublishedPlan = {
  room: squareRoom.room,
  tables: squareRoom.tables.map((spot, i) => ({ ...spot, names: names[i] ?? [null, null] })),
};

/** Until teachers can publish, one made-up plan can be opened. */
export function findPublishedPlan(code: string): PublishedPlan | null {
  return code === "EKSEMPEL" ? example : null;
}

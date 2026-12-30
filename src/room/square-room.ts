import type { Room, Spot } from "./room";

/** A made-up room of 8 x 8 metres with 12 tables, until we have drawings of the real ones. */
export const squareRoom: { room: Room; tables: Spot[] } = {
  room: { width: 800, depth: 800 },
  tables: [118, 312, 506, 700].flatMap((y) => [135, 400, 665].map((x) => ({ x, y }))),
};

// Rooms for the tests: some that teachers often make, and as many by chance as a test asks for.
import { isFree, type PlacedTable } from "../../../room/placing";
import { ANGLES, type Room, type Standing } from "../../../room/room";
import { random } from "../look/random";
import type { Plan } from "./seats";

/** Chance that is the same each time. Small numbers alone give too similar a start. */
export const chance = (seed: number) => random(1 + seed * 104_729);

const SQUARE: Room = { width: 800, depth: 800 };
const name = (i: number) => `Elev ${i + 1}`;

/** Everyone gets the next seat, and nobody sits at a seat that `isEmpty`. */
function seated(
  room: Room,
  tables: readonly Standing[],
  isEmpty: (seat: number) => boolean = () => false,
): Plan {
  const nameAt = (seat: number) => (isEmpty(seat) ? null : name(seat));
  return {
    room,
    tables: tables.map((table, i) => ({ ...table, names: [nameAt(i * 2), nameAt(i * 2 + 1)] })),
  };
}

export const rows = seated(
  SQUARE,
  [150, 325, 500, 675].flatMap((y) => [135, 400, 665].map((x) => ({ x, y }))),
);

/** Two arms that face each other, and a back that faces the board. */
export const horseshoe = seated(SQUARE, [
  ...[200, 320, 440, 560].map((y) => ({ x: 100, y, angle: 90 })),
  ...[220, 340, 460, 580].map((x) => ({ x, y: 720 })),
  ...[200, 320, 440, 560].map((y) => ({ x: 700, y, angle: 270 })),
]);

/** Two and two tables with their fronts together. */
export const groups = seated(
  SQUARE,
  [200, 600].flatMap((x) =>
    [150, 400, 650].flatMap((y) => [
      { x, y: y - 52.5, angle: 180 },
      { x, y: y + 52.5 },
    ]),
  ),
);

/** Tables that stand and turn any way there is space for, with some of the seats empty. */
export function madeUpPlan(seed: number): Plan {
  const next = chance(seed);
  const room = { width: 500 + Math.round(next() * 700), depth: 500 + Math.round(next() * 700) };
  const tables: PlacedTable[] = [];
  for (let i = 0; i < 40; i++) {
    const table = {
      x: Math.round(next() * room.width),
      y: Math.round(next() * room.depth),
      angle: ANGLES[Math.floor(next() * ANGLES.length)]!,
    };
    if (isFree(table, tables, room)) tables.push(table);
  }
  const empty = next() * 0.6;
  // The first seat is always taken, because nobody plays a film without anyone in it.
  return seated(room, tables, (seat) => seat > 0 && next() < empty);
}

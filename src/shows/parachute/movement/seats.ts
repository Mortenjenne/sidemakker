// Where the tables of the classroom stand, and where everyone sits. It is 8 x 8 metres, with the board
// at -z.
import { V } from "./curves";

export const ROOM = 8;
/** How far behind the middle of the table you sit. */
const CHAIR = 0.52;
export const SEAT_HEIGHT = 0.47;

const COLUMNS = [-2.65, 0, 2.65];
const ROWS = [-2.7, -0.95, 0.8, 2.55];

/** The middle of each table. The board is at -z, and the first tables are closest to it. */
export const TABLES = ROWS.flatMap((z) => COLUMNS.map((x) => ({ x, z })));

/** Where student `i` sits: two at each table. */
export function seatOf(i: number) {
  const { x, z } = TABLES[Math.floor(i / 2) % TABLES.length]!;
  return V(x + (i % 2 ? 0.3 : -0.3), 0, z + CHAIR);
}

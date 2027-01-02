// The teacher's room and tables in metres, and where everyone sits. The middle of the room is at 0, and
// the board is at -z. How the tables stand comes from the plan, and nothing here decides it again.
import {
  angleOf,
  inRoom,
  tableNumber,
  TOP,
  type Room,
  type Spot,
  type Standing,
} from "../../../room/room";
import { V } from "./curves";

type Name = string | null;

/** What the film gets to know: the room, and the tables with a name or nobody at each seat. */
export type Plan = {
  room: Room;
  tables: readonly (Standing & { number?: number; names: readonly [Name, Name] })[];
};
export type Table = Plan["tables"][number];

export const SEAT_HEIGHT = 0.47;
/** How far behind the middle of the table top you sit, and how far to the side, in centimetres. */
const CHAIR = { behind: 50, aside: 30 };

/** The width and depth of a room in metres. */
export type Size = { width: number; depth: number };
export const sizeOf = ({ width, depth }: Room): Size => ({
  width: width / 100,
  depth: depth / 100,
});

/** A spot that is told as seen from a table, as a place on the floor of the film's room. */
export function onFloor(room: Room, table: Standing, spot: Spot) {
  const { x, y } = inRoom(table, spot);
  return V((x - room.width / 2) / 100, 0, (y - room.depth / 2) / 100);
}

/** The middle of the table top. */
export const topOf = (room: Room, table: Standing) => onFloor(room, table, { x: 0, y: TOP.middle });

/** Where you sit: 0 is the first seat of a table and 1 is the second. */
export const seatOf = (room: Room, table: Standing, side: number) =>
  onFloor(room, table, { x: side ? CHAIR.aside : -CHAIR.aside, y: TOP.middle + CHAIR.behind });

/**
 * Where a name lies on the table top in the drawing that the film ends as: one above the other, or each
 * on its own half where the table is turned to the side.
 */
export function labelOf(room: Room, table: Standing, side: number) {
  const isAside = angleOf(table) % 180 !== 0;
  const [along, across] = isAside ? [30, 0] : [14, 15];
  return onFloor(room, table, {
    x: side ? along : -along,
    y: TOP.middle + (side ? across : -across),
  });
}

/** How far something that faces the board is turned to stand as the table does, around the y axis. */
export const turnOf = (table: Standing) => (-angleOf(table) * Math.PI) / 180;

export const numberOf = (plan: Plan, table: number) => tableNumber(plan.tables[table]!, table + 1);

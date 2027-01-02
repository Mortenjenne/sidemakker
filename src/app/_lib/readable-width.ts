import { FOOTPRINT, roomToGrow, type Room, type Standing } from "../../room/room";
import { nameShares } from "./name-share";

/** The smallest a table may be, in rem, before the names on it get hard to read. */
const SMALLEST_TABLE = 5;
/** And the least space for a name on a turned table, where it can't use the whole width. */
const SMALLEST_NAME = 3.75;
/** Larger than this takes more scrolling than it is worth. Only for tables that stand very oddly. */
const LARGEST_TABLE = 9;
/** A narrower room than this fits on any phone. */
const PHONE = 20;
/** From this width, in rem, the drawing is on something larger. The same as in seat-drawing-styles.ts. */
export const COMPUTER = 30;

/** How many times larger than life the tables are drawn. A little less than there is space for. */
export const tableGrowth = (room: Room, tables: readonly Standing[]) =>
  Math.max(1, roomToGrow(room, tables) * 0.97);

/** How wide a table has to be for its names to be readable, in rem. All of them have the same size. */
export const smallestTable = (tables: readonly Standing[], grow: number) =>
  Math.min(
    LARGEST_TABLE,
    Math.max(SMALLEST_TABLE, SMALLEST_NAME / Math.min(...nameShares(tables, grow))),
  );

/**
 * How wide the room has to be drawn for the names to be readable, in rem. Null if it fits on a phone.
 * Where the tables stand close, a phone is too narrow, and the room scrolls sideways. On a computer the
 * whole room is seen at once, so there turned tables don't ask for more than the others.
 */
export function readableWidth(
  room: Room,
  tables: readonly Standing[],
  on: "phone" | "computer" = "phone",
): number | null {
  if (tables.length === 0) return null;
  const grow = tableGrowth(room, tables);
  const table = on === "phone" ? smallestTable(tables, grow) : SMALLEST_TABLE;
  const width = (table * room.width) / (FOOTPRINT.width * grow);
  return width > PHONE ? width : null;
}

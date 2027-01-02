import { FOOTPRINT, roomToGrow, type Room, type Spot } from "../../room/room";

/** The smallest a table may be, in rem, before the names on it get hard to read. */
const SMALLEST_TABLE = 5;
/** A narrower room than this fits on any phone. */
const PHONE = 20;

/** How many times larger than life the tables are drawn. A little less than there is space for. */
export const tableGrowth = (room: Room, tables: readonly Spot[]) =>
  Math.max(1, roomToGrow(room, tables) * 0.97);

/**
 * How wide the room has to be drawn for the names to be readable, in rem. Null if it fits on a phone.
 * Where the tables stand close, a phone is too narrow, and the room scrolls sideways.
 */
export function readableWidth(room: Room, tables: readonly Spot[]): number | null {
  if (tables.length === 0) return null;
  const table = (FOOTPRINT.width / room.width) * tableGrowth(room, tables);
  const width = SMALLEST_TABLE / table;
  return width > PHONE ? width : null;
}

import { othersThan } from "./moving";
import { isFree, nearestFree, type PlacedTable } from "./placing";
import { angleOf, type Room, type Spot, type Standing } from "./room";

/** How far "Drej" turns a table, in degrees clockwise. */
const TURN = 45;

/**
 * Where a table stands after one more turn. `from` is where it stood before the first one: it turns
 * there if there is space, and otherwise at the nearest free spot. So eight turns always bring it back.
 * Null if there is no space in the room.
 */
export function turnSpot(
  tables: readonly Standing[],
  table: number,
  { x, y }: Spot,
  room: Room,
): PlacedTable | null {
  const stands = tables[table - 1];
  if (!stands) return null;
  const others = othersThan(tables, table);
  const turned = { x, y, angle: (angleOf(stands) + TURN) % 360 };
  return isFree(turned, others, room) ? turned : nearestFree(turned, others, room);
}

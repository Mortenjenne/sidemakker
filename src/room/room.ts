/** Everything in here is in centimetres, seen from above, with the board along the top wall. */
export type Room = { width: number; depth: number };

/** The middle of a table and its chairs, measured from the top left corner of the room. */
export type Spot = { x: number; y: number };

/** A table of 120 x 60 with room for the two chairs behind it. */
export const FOOTPRINT = { width: 120, depth: 105 };

/**
 * How many times larger than life the tables can be drawn before they meet each other or a wall.
 * On a phone a table in true size is too small for a name, so the drawing uses the space around it.
 */
export function roomToGrow(room: Room, spots: readonly Spot[]): number {
  const limits = spots.flatMap((spot, i) => [
    toWall(room, spot),
    ...spots.slice(i + 1).map((other) => toMeet(spot, other)),
  ]);
  return limits.length > 0 ? Math.max(1, Math.min(...limits)) : 1;
}

function toWall(room: Room, { x, y }: Spot): number {
  const sideways = Math.min(x, room.width - x) / (FOOTPRINT.width / 2);
  const lengthways = Math.min(y, room.depth - y) / (FOOTPRINT.depth / 2);
  return Math.min(sideways, lengthways);
}

function toMeet(a: Spot, b: Spot): number {
  return Math.max(Math.abs(a.x - b.x) / FOOTPRINT.width, Math.abs(a.y - b.y) / FOOTPRINT.depth);
}

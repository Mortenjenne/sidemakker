/** Everything in here is in centimetres, seen from above, with the board along the top wall. */
export type Room = { width: number; depth: number };

/** The middle of a table and its chairs, measured from the top left corner of the room. */
export type Spot = { x: number; y: number };

/**
 * How a table stands. The angle is in degrees clockwise, in steps of 45. It is left out for a table that
 * faces the board, so that plans from before tables could be turned are still the same.
 */
export type Standing = Spot & { angle?: number };

/** Before the first addition or removal, both come from the table's position in the room. */
export type Table = Standing & { key?: string; number?: number };
export const tableKey = (table: Table, position: number) => table.key ?? String(position);
export const tableNumber = (table: Table, position: number) => table.number ?? position;

/** A direction in the room, one long. */
export type Towards = readonly [x: number, y: number];

/** A table of 120 x 60 with room for the two chairs behind it. */
export const FOOTPRINT = { width: 120, depth: 105 };
/** The table top in it. Its middle is further towards the board than that of the whole. */
export const TOP = { width: 120, depth: 60, middle: -22.5 };
/** The ways a table can be turned, in degrees clockwise. */
export const ANGLES = [0, 45, 90, 135, 180, 225, 270, 315] as const;

export const angleOf = ({ angle = 0 }: Standing) => angle;
export const distance = (one: Spot, other: Spot) => Math.hypot(one.x - other.x, one.y - other.y);

/** The directions of a table's long and short side. */
export function sidesOf({ angle = 0 }: Standing): [Towards, Towards] {
  const turned = (angle * Math.PI) / 180;
  return [
    [Math.cos(turned), Math.sin(turned)],
    [-Math.sin(turned), Math.cos(turned)],
  ];
}

/** A spot that is told as seen from a table, which then faces upwards, as a spot in the room. */
export function inRoom(table: Standing, { x, y }: Spot): Spot {
  const [along, across] = sidesOf(table);
  return {
    x: table.x + x * along[0] + y * across[0],
    y: table.y + x * along[1] + y * across[1],
  };
}

/**
 * How many times larger than life the tables can be drawn before they meet each other or a wall.
 * On a phone a table in true size is too small for a name, so the drawing uses the space around it.
 */
export function roomToGrow(room: Room, tables: readonly Standing[]): number {
  const limits = tables.flatMap((table, i) => [
    toWall(room, table),
    ...tables.slice(i + 1).map((other) => toMeet(table, other)),
  ]);
  return limits.length > 0 ? Math.max(1, Math.min(...limits)) : 1;
}

/** Whichever wall it meets first. */
function toWall(room: Room, table: Standing): number {
  const { x, y } = table;
  const sideways = Math.min(x, room.width - x) / reach(table, [1, 0]);
  const lengthways = Math.min(y, room.depth - y) / reach(table, [0, 1]);
  return Math.min(sideways, lengthways);
}

/** Two tables are apart for as long as a gap can be seen between them along one of their sides. */
function toMeet(a: Standing, b: Standing): number {
  return Math.max(
    ...[...sidesOf(a), ...sidesOf(b)].map(
      (side) =>
        Math.abs((a.x - b.x) * side[0] + (a.y - b.y) * side[1]) / (reach(a, side) + reach(b, side)),
    ),
  );
}

/** How far a table reaches from its middle in a direction. */
function reach(table: Standing, [x, y]: Towards): number {
  const [along, across] = sidesOf(table).map((side) => Math.abs(side[0] * x + side[1] * y));
  return (along! * FOOTPRINT.width + across! * FOOTPRINT.depth) / 2;
}

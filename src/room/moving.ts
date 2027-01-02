import { isFree, nearestFree, overlaps } from "./placing";
import { FOOTPRINT, type Room, type Spot } from "./room";

/** What the page and the server agree on when a table is moved. Tables are counted from 1. */

export type Direction = "left" | "right" | "up" | "down";

/** How far an arrow moves a table, in centimetres. */
const STEP = 10;
/** How much further a table moves to stand against another, in centimetres. */
const SNAP = 25;
const TOWARDS: Record<Direction, Spot> = {
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
};

/** All tables face the board so far. */
const standing = ({ x, y }: Spot) => ({ x, y, angle: 0 });
const othersThan = (tables: readonly Spot[], table: number) =>
  tables.filter((_, i) => i !== table - 1).map(standing);

/** The tables after one has moved. Null if there is no such table, or the spot isn't free. */
export function moveTable<Table extends Spot>(
  tables: readonly Table[],
  table: number,
  { x, y }: Spot,
  room: Room,
): Table[] | null {
  const moving = tables[table - 1];
  if (!moving || !isFree(standing({ x, y }), othersThan(tables, table), room)) return null;
  return tables.with(table - 1, { ...moving, x, y });
}

/**
 * Where a table lands when it is dropped: the nearest free spot, or right against another table and in
 * line with it if that is close by, because tables often stand in groups. On top of another table it
 * is always beside that one, if there is space. Null if there is no free spot.
 */
export function dropSpot(
  tables: readonly Spot[],
  table: number,
  at: Spot,
  room: Room,
): Spot | null {
  const others = othersThan(tables, table);
  const nearest = nearestFree(standing(at), others, room);
  if (!nearest) return null;
  const under = others.filter((other) => overlaps(standing(at), other));
  const isClose = (spot: Spot) =>
    under.length > 0
      ? distance(at, spot) <= distance(at, nearest) + SNAP
      : // From the free spot, because the table may be dropped far outside the room.
        distance(nearest, spot) <= SNAP;
  const [together] = (under.length > 0 ? under : others)
    .flatMap(spotsAround)
    .filter(isClose)
    .toSorted((one, other) => distance(at, one) - distance(at, other))
    .filter((spot) => isFree(standing(spot), others, room));
  const { x, y } = together ?? nearest;
  return { x, y };
}

const distance = (one: Spot, other: Spot) => Math.hypot(one.x - other.x, one.y - other.y);

/** The four spots where a table touches this one and is in line with it. */
const spotsAround = ({ x, y }: Spot): Spot[] => [
  { x: x - FOOTPRINT.width, y },
  { x: x + FOOTPRINT.width, y },
  { x, y: y - FOOTPRINT.depth },
  { x, y: y + FOOTPRINT.depth },
];

/**
 * Where an arrow takes a table. Close to a wall or another table the step is shorter, so that they can
 * touch. Null if the table can't go any further.
 */
export function stepSpot(
  tables: readonly Spot[],
  table: number,
  direction: Direction,
  room: Room,
): Spot | null {
  const from = tables[table - 1];
  if (!from) return null;
  const others = othersThan(tables, table);
  const towards = TOWARDS[direction];
  for (let far = STEP; far > 0; far--) {
    const spot = { x: from.x + towards.x * far, y: from.y + towards.y * far };
    if (isFree(standing(spot), others, room)) return spot;
  }
  return null;
}

export const isSameSpot = (one: Spot, other: Spot) => one.x === other.x && one.y === other.y;

/** True if every table stands in the same spot. */
export const isSameRoom = (one: readonly Spot[], other: readonly Spot[]): boolean =>
  one.length === other.length && one.every((spot, i) => isSameSpot(spot, other[i]!));

import { isFree, nearestFree, overlaps } from "./placing";
import { FOOTPRINT, type Room, type Spot } from "./room";

/** What the page and the server agree on when a table is moved. Tables are counted from 1. */

export type Direction = "left" | "right" | "up" | "down";

/** How far an arrow moves a table, in centimetres. */
const STEP = 10;
/** A smaller gap than this closes when a table is dropped. A larger one is there on purpose. */
const TOGETHER = 10;
/** How far out of line a table may be, and still be put in line: against another, and with a gap. */
const OUT_OF_LINE = { together: 20, apart: 10 };
/** The largest gap to a table that it is put in line with. */
const NEIGHBOUR = 100;
/** How far a table is pulled from the hand, and how much further it goes to stand beside the one below. */
const PULL = 25;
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
 * Where a table lands when it is dropped: the nearest free spot, but in line with a table beside it,
 * and right against that one if there is hardly a gap, because tables often stand in groups. On top of
 * another table it is always beside that one, if there is space. Null if there is no free spot.
 */
export function dropSpot(
  tables: readonly Spot[],
  table: number,
  at: Spot,
  room: Room,
): Spot | null {
  const others = othersThan(tables, table);
  const isOpen = (spot: Spot) => isFree(standing(spot), others, room);
  const here = { x: Math.round(at.x), y: Math.round(at.y) };
  const nearest = isOpen(here) ? here : nearestFree(standing(at), others, room);
  if (!nearest) return null;
  const closestTo = (from: Spot, spots: Spot[]) =>
    spots.toSorted((one, other) => distance(from, one) - distance(from, other)).find(isOpen);
  const under = others.filter((other) => overlaps(standing(at), other));
  const beside = under
    .flatMap(spotsAround)
    .filter((spot) => distance(at, spot) <= distance(at, nearest) + PULL);
  const { x, y } =
    closestTo(at, beside) ??
    // From the free spot, because the table may be dropped far outside the room.
    closestTo(
      nearest,
      others.flatMap((other) => againstIt(nearest, other)),
    ) ??
    closestTo(
      nearest,
      others.flatMap((other) => inLineWithIt(nearest, other)),
    ) ??
    nearest;
  return { x, y };
}

/** How one table stands beside another: the gap between them, and how far out of line they are. */
const sides = (at: Spot, other: Spot) => {
  const [x, y] = [Math.abs(at.x - other.x), Math.abs(at.y - other.y)];
  return [
    { gap: x - FOOTPRINT.width, off: y, line: { x: at.x, y: other.y } },
    { gap: y - FOOTPRINT.depth, off: x, line: { x: other.x, y: at.y } },
  ];
};

const againstIt = (at: Spot, other: Spot): Spot[] =>
  sides(at, other)
    .filter(({ gap, off }) => Math.abs(gap) <= TOGETHER && off <= OUT_OF_LINE.together)
    .flatMap(({ line }) => spotsAround(other).filter((spot) => distance(line, spot) <= TOGETHER));

const inLineWithIt = (at: Spot, other: Spot): Spot[] =>
  sides(at, other)
    .filter(({ gap, off }) => gap > TOGETHER && gap <= NEIGHBOUR && off <= OUT_OF_LINE.apart)
    .map(({ line }) => line);

const distance = (one: Spot, other: Spot) => Math.hypot(one.x - other.x, one.y - other.y);

/** The tables that one in this spot would stand together with: they touch, and they are in line. */
export const tablesBeside = (tables: readonly Spot[], table: number, at: Spot): number[] =>
  tables.flatMap((other, i) =>
    i !== table - 1 && spotsAround(other).some((spot) => isSameSpot(spot, at)) ? [i + 1] : [],
  );

/** The tables that one in this spot would be in line with, with a gap between them. */
export const tablesInLine = (tables: readonly Spot[], table: number, at: Spot): number[] =>
  tables.flatMap((other, i) =>
    i !== table - 1 &&
    sides(at, other).some(({ gap, off }) => gap > 0 && gap <= NEIGHBOUR && off === 0)
      ? [i + 1]
      : [],
  );

/**
 * Where a table in the air is pulled to, like a magnet, when it is held close to where it would stand
 * together or in line with others. Null if it follows the hand.
 */
export function heldSpot(
  tables: readonly Spot[],
  table: number,
  at: Spot,
  landing: Spot | null,
): Spot | null {
  if (!landing || distance(at, landing) > PULL) return null;
  const neighbours = [tablesBeside, tablesInLine].flatMap((find) => find(tables, table, landing));
  return neighbours.length > 0 ? landing : null;
}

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

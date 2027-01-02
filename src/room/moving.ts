import { isFree, nearestFree, overlaps } from "./placing";
import type { Room, Spot, Standing } from "./room";
import {
  isTogether,
  onHalves,
  sharedLine,
  spotsAgainst,
  spotsAround,
  spotsInLine,
} from "./snapping";

/** What the page and the server agree on when a table is moved. Tables are counted from 1. */

export type Direction = "left" | "right" | "up" | "down";

/** How far an arrow moves a table, in centimetres. */
const STEP = 10;
/** How far a table is pulled from the hand, and how much further it goes to stand beside the one below. */
const PULL = 25;
const TOWARDS: Record<Direction, Spot> = {
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
};

export const angleOf = ({ angle = 0 }: Standing) => angle;
const standing = ({ x, y, angle = 0 }: Standing) => ({ x, y, angle });
export const othersThan = (tables: readonly Standing[], table: number) =>
  tables.filter((_, i) => i !== table - 1).map(standing);

/**
 * The tables after one has moved, or turned if `to` has an angle. Null if there is no such table, or
 * the spot isn't free.
 */
export function moveTable<Table extends Standing>(
  tables: readonly Table[],
  table: number,
  to: Standing,
  room: Room,
): Table[] | null {
  const moving = tables[table - 1];
  if (!moving) return null;
  const { x, y, angle } = standing({ angle: angleOf(moving), ...to });
  if (!isFree({ x, y, angle }, othersThan(tables, table), room)) return null;
  const { angle: _, ...rest } = moving;
  const moved = { ...rest, x, y, ...(angle === 0 ? {} : { angle }) };
  return tables.with(table - 1, moved as Table);
}

/**
 * Where a table lands when it is dropped: the nearest free spot, but in line with a table beside it,
 * and right against that one if there is hardly a gap, because tables often stand in groups. On top of
 * another table it is always beside that one, if there is space. Null if there is no free spot.
 */
export function dropSpot(
  tables: readonly Standing[],
  table: number,
  { x: atX, y: atY }: Spot,
  room: Room,
): Spot | null {
  const others = othersThan(tables, table);
  const angle = angleOf(tables[table - 1]!);
  const at = { x: atX, y: atY, angle };
  const isOpen = (spot: Spot) => isFree({ ...spot, angle }, others, room);
  const here = { x: Math.round(at.x), y: Math.round(at.y), angle };
  const nearest = isOpen(here) ? here : nearestFree(at, others, room);
  if (!nearest) return null;
  const closestTo = (from: Spot, spots: Spot[]) =>
    spots
      .toSorted((one, other) => distance(from, one) - distance(from, other))
      .flatMap(onHalves)
      .find(isOpen);
  const under = others.filter((other) => overlaps(at, other));
  const beside = under
    .flatMap((other) => spotsAround(other, angle))
    .filter((spot) => distance(at, spot) <= distance(at, nearest) + PULL);
  // From the free spot, because the table may be dropped far outside the room.
  const stands = { ...nearest, angle };
  const { x, y } =
    closestTo(at, beside) ??
    closestTo(
      nearest,
      others.flatMap((other) => spotsAgainst(stands, other)),
    ) ??
    closestTo(
      nearest,
      others.flatMap((other) => spotsInLine(stands, other)),
    ) ??
    nearest;
  return { x, y };
}

const distance = (one: Spot, other: Spot) => Math.hypot(one.x - other.x, one.y - other.y);

/** One of the tables as it would stand in another spot. */
const standingAt = (tables: readonly Standing[], table: number, { x, y }: Spot) => ({
  x,
  y,
  angle: angleOf(tables[table - 1]!),
});

/** The tables that one in this spot would stand together with: they touch, and they are in line. */
export const tablesBeside = (tables: readonly Standing[], table: number, at: Spot): number[] =>
  tables.flatMap((other, i) =>
    i !== table - 1 && isTogether(standingAt(tables, table, at), other) ? [i + 1] : [],
  );

/** The tables that one in this spot would be in line with, with a gap between them. */
export const tablesInLine = (tables: readonly Standing[], table: number, at: Spot): number[] =>
  tables.flatMap((other, i) =>
    i !== table - 1 && sharedLine(standingAt(tables, table, at), other) ? [i + 1] : [],
  );

/** The lines that it shares with those. */
export const linesTo = (tables: readonly Standing[], table: number, at: Spot) =>
  tablesInLine(tables, table, at).map((other) =>
    sharedLine(standingAt(tables, table, at), tables[other - 1]!)!,
  );

/**
 * Where a table in the air is pulled to, like a magnet, when it is held close to where it would stand
 * together or in line with others. Null if it follows the hand.
 */
export function heldSpot(
  tables: readonly Standing[],
  table: number,
  at: Spot,
  landing: Spot | null,
): Spot | null {
  if (!landing || distance(at, landing) > PULL) return null;
  const neighbours = [tablesBeside, tablesInLine].flatMap((find) => find(tables, table, landing));
  return neighbours.length > 0 ? landing : null;
}

/**
 * Where an arrow takes a table. Close to a wall or another table the step is shorter, so that they can
 * touch. Null if the table can't go any further.
 */
export function stepSpot(
  tables: readonly Standing[],
  table: number,
  direction: Direction,
  room: Room,
): Spot | null {
  const stands = tables[table - 1];
  if (!stands) return null;
  const others = othersThan(tables, table);
  const towards = TOWARDS[direction];
  for (let far = STEP; far > 0; far--) {
    const spot = { x: stands.x + towards.x * far, y: stands.y + towards.y * far };
    if (isFree({ ...spot, angle: angleOf(stands) }, others, room)) return spot;
  }
  return null;
}

export const isSameSpot = (one: Spot, other: Spot) => one.x === other.x && one.y === other.y;

export const standsTheSame = (one: Standing, other: Standing) =>
  isSameSpot(one, other) && angleOf(one) === angleOf(other);

/** True if every table stands in the same way. */
export const isSameRoom = (one: readonly Standing[], other: readonly Standing[]): boolean =>
  one.length === other.length && one.every((table, i) => standsTheSame(table, other[i]!));

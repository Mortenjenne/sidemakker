import { FOOTPRINT, type Room, type Spot } from "./room";

/** A table somewhere in the room, turned by some degrees. */
export type PlacedTable = Spot & { angle: number };

type Direction = readonly [x: number, y: number];

const GRID = 5;
/** Tables may touch, and sums with decimals are never quite exact. */
const TOUCH = 0.01;

function sidesOf({ angle }: PlacedTable): [Direction, Direction] {
  const turned = (angle * Math.PI) / 180;
  return [
    [Math.cos(turned), Math.sin(turned)],
    [-Math.sin(turned), Math.cos(turned)],
  ];
}

export function corners(table: PlacedTable): Direction[] {
  const [along, across] = sidesOf(table);
  const w = FOOTPRINT.width / 2;
  const d = FOOTPRINT.depth / 2;
  const outline: Direction[] = [
    [-w, -d],
    [w, -d],
    [w, d],
    [-w, d],
  ];
  return outline.map(([x, y]) => [
    table.x + x * along[0] + y * across[0],
    table.y + x * along[1] + y * across[1],
  ]);
}

/** Two tables are apart if there is a direction to look from where a gap shows between them. */
export function overlaps(a: PlacedTable, b: PlacedTable): boolean {
  const reach = Math.hypot(FOOTPRINT.width, FOOTPRINT.depth);
  if (Math.hypot(a.x - b.x, a.y - b.y) >= reach) return false;
  const cornersOfA = corners(a);
  const cornersOfB = corners(b);
  return [...sidesOf(a), ...sidesOf(b)].every(([x, y]) => {
    const seenFromHere = (corner: Direction) => corner[0] * x + corner[1] * y;
    const ofA = cornersOfA.map(seenFromHere);
    const ofB = cornersOfB.map(seenFromHere);
    return (
      Math.max(...ofA) > Math.min(...ofB) + TOUCH && Math.max(...ofB) > Math.min(...ofA) + TOUCH
    );
  });
}

export function insideRoom(table: PlacedTable, room: Room): boolean {
  return corners(table).every(
    ([x, y]) => x >= -TOUCH && y >= -TOUCH && x <= room.width + TOUCH && y <= room.depth + TOUCH,
  );
}

export function isFree(table: PlacedTable, others: readonly PlacedTable[], room: Room): boolean {
  return insideRoom(table, room) && !others.some((other) => overlaps(table, other));
}

/** Steps outwards from a point, nearest first: small ones close by, larger ones further away. */
const steps = [...ring(200, GRID, 0), ...ring(1200, 20, 200.01)].toSorted(
  (a, b) => a.distance - b.distance,
);

function ring(reach: number, size: number, from: number) {
  const found: { x: number; y: number; distance: number }[] = [];
  for (let x = -reach; x <= reach; x += size) {
    for (let y = -reach; y <= reach; y += size) {
      const distance = Math.hypot(x, y);
      if (distance >= from && distance <= reach) found.push({ x, y, distance });
    }
  }
  return found;
}

function snap(position: number, most: number): number {
  return Math.round(Math.min(Math.max(position, 0), most) / GRID) * GRID;
}

/** The free spot closest to where the table was dropped, or null if there is none. */
export function nearestFree(
  table: PlacedTable,
  others: readonly PlacedTable[],
  room: Room,
): PlacedTable | null {
  const x = snap(table.x, room.width);
  const y = snap(table.y, room.depth);
  for (const step of steps) {
    const spot = { ...table, x: x + step.x, y: y + step.y };
    if (isFree(spot, others, room)) return spot;
  }
  return null;
}

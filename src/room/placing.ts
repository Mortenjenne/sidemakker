import { distance, FOOTPRINT, inRoom, type Room, sidesOf, type Spot } from "./room";

/** A table somewhere in the room, turned by some degrees. */
export type PlacedTable = Spot & { angle: number };

const GRID = 5;
/** Tables may touch, and sums with decimals are never quite exact. */
const TOUCH = 0.01;

export function corners(table: PlacedTable): Spot[] {
  const x = FOOTPRINT.width / 2;
  const y = FOOTPRINT.depth / 2;
  const outline = [
    { x: -x, y: -y },
    { x, y: -y },
    { x, y },
    { x: -x, y },
  ];
  return outline.map((corner) => inRoom(table, corner));
}

/** Two tables are apart if there is a direction to look from where a gap shows between them. */
export function overlaps(a: PlacedTable, b: PlacedTable): boolean {
  const reach = Math.hypot(FOOTPRINT.width, FOOTPRINT.depth);
  if (Math.hypot(a.x - b.x, a.y - b.y) >= reach) return false;
  const cornersOfA = corners(a);
  const cornersOfB = corners(b);
  return [...sidesOf(a), ...sidesOf(b)].every(([x, y]) => {
    const seenFromHere = (corner: Spot) => corner.x * x + corner.y * y;
    const ofA = cornersOfA.map(seenFromHere);
    const ofB = cornersOfB.map(seenFromHere);
    return (
      Math.max(...ofA) > Math.min(...ofB) + TOUCH && Math.max(...ofB) > Math.min(...ofA) + TOUCH
    );
  });
}

export function insideRoom(table: PlacedTable, room: Room): boolean {
  return corners(table).every(
    ({ x, y }) => x >= -TOUCH && y >= -TOUCH && x <= room.width + TOUCH && y <= room.depth + TOUCH,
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
      const away = Math.hypot(x, y);
      if (away >= from && away <= reach) found.push({ x, y, distance: away });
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

type Bounds = { left: number; right: number; top: number; bottom: number };
const overlap = (at: Spot, other: PlacedTable) => overlaps({ ...at, angle: 0 }, other);

function halvesOf(box: Bounds): [Bounds, Bounds] {
  const { left, right, top, bottom } = box;
  if (right - left >= bottom - top) {
    const middle = Math.floor(left + right) / 2;
    return [
      { ...box, right: middle },
      { ...box, left: middle + 0.5 },
    ];
  }
  const middle = Math.floor(top + bottom) / 2;
  return [
    { ...box, bottom: middle },
    { ...box, top: middle + 0.5 },
  ];
}

/** The closest usable centre, at the same half-centimetre precision used for moving tables. */
export function spotForNewTable(room: Room, others: readonly PlacedTable[]): Spot | null {
  const centre = { x: room.width / 2, y: room.depth / 2 };
  const fit = {
    left: FOOTPRINT.width / 2,
    right: room.width - FOOTPRINT.width / 2,
    top: FOOTPRINT.depth / 2,
    bottom: room.depth - FOOTPRINT.depth / 2,
  };
  if (fit.left > fit.right || fit.top > fit.bottom) return null;
  const closest = ({ left, right, top, bottom }: Bounds) => ({
    x: Math.min(right, Math.max(left, centre.x)),
    y: Math.min(bottom, Math.max(top, centre.y)),
  });
  let best: Spot | null = null;
  let bestDistance = Infinity;

  function search(box: Bounds) {
    const here = closest(box);
    const away = distance(centre, here);
    if (away >= bestDistance) return;
    const blocking = others.filter((other) => overlap(here, other));
    if (blocking.length === 0) {
      best = here;
      bestDistance = away;
      return;
    }

    // The positions that overlap one table form a convex region. If it covers all four corners,
    // it also covers everything in between, so there is no need to test every half centimetre.
    const { left, right, top, bottom } = box;
    const limits = [
      { x: left, y: top },
      { x: right, y: top },
      { x: left, y: bottom },
      { x: right, y: bottom },
    ];
    if (blocking.some((other) => limits.every((corner) => overlap(corner, other)))) return;
    const halves = halvesOf(box);
    halves.sort((a, b) => distance(centre, closest(a)) - distance(centre, closest(b)));
    for (const half of halves) search(half);
  }

  search(fit);
  return best;
}

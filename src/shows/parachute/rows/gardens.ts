// Where everything in and around the small houses is. The houses themselves are in rows.ts.
import { GROUND } from "../look/light";
import { random } from "../look/random";
import type { At, Place } from "../look/shapes";
import type { AreaMap } from "../city/map";
import type { Tree } from "../surroundings/trees";
import { GARDEN, HALF, RIDGE, WIDE } from "./measures";

const nothing = () => ({
  homes: [] as Place[],
  /** The two ends of a row, which are each other's mirror. */
  ends: [[], []] as [Place[], Place[]],
  chimneys: [] as Place[],
  hedges: [] as Place[],
  fences: [] as Place[],
  sheds: [] as Place[],
  bushes: [] as Place[],
  steps: [] as Place[],
  trees: [] as Tree[],
});
type Things = ReturnType<typeof nothing>;

/** How far along the row, how far out from the middle of the house, and how high. */
type Spot = (s: number, out: number, y?: number) => At;
/** One house: where it is along the row, how wide it is, and which way it faces. */
type Home = { at: Spot; s: number; step: number; turn: number; side: number; i: number };
type Next = () => number;

const tree = ([x, , z]: At, wide: number): Tree => [x, z, wide];

/** Hedges with an opening to the door, and something of its own in every garden. */
function inFront(things: Things, { at, s, step, turn, side, i }: Home, next: Next) {
  const { hedges, fences, steps, bushes, trees } = things;
  const edge = HALF + GARDEN;
  hedges.push([...at(s + step / 2, HALF + GARDEN / 2, 0.45), turn + Math.PI / 2, 1]);
  const isHedge = next() < 0.6;
  (isHedge ? hedges : fences).push([...at(s + step * 0.12, edge, 0.45), turn, 1.02]);
  steps.push([...at(s - (i % 2 ? -1 : 1) * side * 1.85, HALF + 0.35, 0.12), turn]);
  for (let n = 0; n < 3; n++)
    bushes.push([
      ...at(s + (next() - 0.5) * 4.6, HALF + 0.7 + next() * 2.2, 0.35 + next() * 0.3),
      next() * 6,
      0.6 + next() * 0.9,
    ]);
  if (next() < 0.22) {
    const spot = at(s + (next() - 0.5) * 3, HALF + 2);
    trees.push(tree(spot, 1 + next() * 0.8));
  }
}

/** A board fence between the yards, and often a small shed. */
function behind({ fences, sheds, trees }: Things, { at, s, step, turn }: Home, next: Next) {
  fences.push([...at(s + step / 2, -HALF - 1.9, 0.75), turn + Math.PI / 2, 0.8]);
  if (next() < 0.55) sheds.push([...at(s + 1.2, -HALF - 2.7, 1), turn]);
  if (next() < 0.14) trees.push(tree(at(s - 1, -HALF - 2.4), 1.4 + next() * 0.9));
}

function row(things: Things, [ax, az, bx, bz, , side]: AreaMap["rows"][number], next: Next) {
  const [x0, z0, x1, z1] = [ax / 10, az / 10, bx / 10, bz / 10];
  const long = Math.hypot(x1 - x0, z1 - z0);
  const [dx, dz] = [(x1 - x0) / long, (z1 - z0) / long];
  // Towards the street: a right angle from the row, on the side the map gives.
  const [fx, fz] = [dz * side, -dx * side];
  const turn = Math.atan2(-fz, fx);
  const count = Math.max(1, Math.round(long / WIDE));
  const step = long / count;
  const at: Spot = (s, out, y = 0) => [x0 + dx * s + fx * out, GROUND + y, z0 + dz * s + fz * out];
  for (let i = 0; i < count; i++) {
    const s = (i + 0.5) * step;
    const home = { at, s, step, turn, side, i };
    things.homes.push([...at(s, 0), turn, step / WIDE]);
    things.chimneys.push([...at(s + step / 2, -0.7, RIDGE + 0.25), turn]);
    inFront(things, home, next);
    behind(things, home, next);
    // In the middle of the street, where the cars go slowly, there are trees here and there.
    if (i % 4 === 2) things.trees.push(tree(at(s, HALF + GARDEN + 1), 1.9 + next() * 0.7));
  }
  const first = side > 0 ? 1 : 0;
  things.ends[first].push([...at(step / 2, 0), turn]);
  things.ends[first === 1 ? 0 : 1].push([...at(long - step / 2, 0), turn]);
}

export function laidOut(rows: AreaMap["rows"]) {
  const next = random(57);
  const things = nothing();
  for (const one of rows) row(things, one, next);
  return things;
}

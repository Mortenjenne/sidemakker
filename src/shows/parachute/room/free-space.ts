// The plan knows nothing of shelves and plants, so they only stand where the teacher has put no table.
import { corners } from "../../../room/placing";
import { angleOf } from "../../../room/room";
import { sizeOf, type Plan } from "../movement/seats";

/** The middle of something on the floor, and how wide and deep it is, in metres. */
export type Box = { x: number; z: number; wide: number; deep: number };

/** Tables may stand right beside it. */
const TOUCH = 0.03;

/** Tells if a place on the floor is free of tables and their chairs. */
export function freeSpace({ room, tables }: Plan) {
  const { width, depth } = sizeOf(room);
  const taken = tables.map((table) => {
    const found = corners({ x: table.x, y: table.y, angle: angleOf(table) });
    const xs = found.map(({ x }) => x / 100 - width / 2);
    const zs = found.map(({ y }) => y / 100 - depth / 2);
    return {
      left: Math.min(...xs),
      right: Math.max(...xs),
      top: Math.min(...zs),
      bottom: Math.max(...zs),
    };
  });
  return ({ x, z, wide, deep }: Box) =>
    taken.every(
      ({ left, right, top, bottom }) =>
        x + wide / 2 <= left + TOUCH ||
        x - wide / 2 >= right - TOUCH ||
        z + deep / 2 <= top + TOUCH ||
        z - deep / 2 >= bottom - TOUCH,
    );
}

/** The longest free stretch along a wall, of the pieces in order. Null if all of them are taken. */
export function longestRun(pieces: readonly Box[], isFree: (box: Box) => boolean) {
  let best: Box[] = [];
  let run: Box[] = [];
  for (const piece of pieces) {
    run = isFree(piece) ? [...run, piece] : [];
    if (run.length > best.length) best = run;
  }
  const [first, last] = [best[0], best.at(-1)];
  return first && last ? { from: first.z - first.deep / 2, to: last.z + last.deep / 2 } : null;
}

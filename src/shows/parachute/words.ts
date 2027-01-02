import type { Jump } from "./movement/jump";

/** What can be told next to the picture. */
export type Words = {
  /** How many are still in the air. */
  inAir: number;
  /** Those who have just landed: one or two at the same table. */
  landed: readonly string[];
  /** The number of their table. */
  table: number | null;
};

/** `jumps` are in the order they land. */
export function wordsAt(t: number, jumps: readonly Jump[]): Words {
  const inAir = jumps.filter(({ exit, land }) => t >= exit && t < land).length;
  // A little early, so the name is there when they touch the chair.
  const last = jumps.findLast(({ land }) => t >= land - 0.25);
  if (!last || t >= last.land + 2.6) return { inAir, landed: [], table: null };
  const landed = jumps.filter(({ pair, i }) => pair === last.pair && i <= last.i);
  return { inAir, landed: landed.map(({ name }) => name), table: last.number };
}

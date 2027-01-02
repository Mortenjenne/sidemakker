import type { Jump } from "./movement/jump";

/** What can be told next to the picture. */
export type Words = {
  /** How many are still in the air. */
  inAir: number;
  /** Those who have just landed: one or two at the same table. */
  landed: readonly string[];
};

/** `names` are in the same order as `jumps`, which is the order they land in. */
export function wordsAt(t: number, jumps: readonly Jump[], names: readonly string[]): Words {
  const inAir = jumps.filter(({ exit, land }) => t >= exit && t < land).length;
  // A little early, so the name is there when they touch the chair.
  const last = jumps.findLast(({ land }) => t >= land - 0.25);
  if (!last || t >= last.land + 2.6) return { inAir, landed: [] };
  return { inAir, landed: names.slice(Math.floor(last.i / 2) * 2, last.i + 1) };
}

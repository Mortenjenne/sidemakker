/**
 * The streets, lakes, trees and houses around the school, from OpenStreetMap. The README beside the map
 * says what each number is. Everything is in tenths of a metre, one number after the other.
 */
export type AreaMap = {
  houses: [far: number, floors: number, inset: number, ...rings: number[][]][];
  rows: [ax: number, az: number, bx: number, bz: number, deep: number, side: number][];
  roads: [wide: number, ...line: number[]][];
  water: number[][][];
  green: number[][][];
  trees: number[];
};

/** A place on the ground, in metres from the classroom. */
export type Point = [x: number, z: number];

export const points = (flat: readonly number[]) =>
  Array.from({ length: flat.length / 2 }, (_, i): Point => [
    flat[i * 2]! / 10,
    flat[i * 2 + 1]! / 10,
  ]);

/** Every side of a ring: from, to, and its number. */
export const sidesOf = (ring: readonly Point[]) =>
  ring.map((from, i) => ({ from, to: ring[(i + 1) % ring.length]!, i }));

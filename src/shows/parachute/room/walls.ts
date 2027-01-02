import * as THREE from "three";
import { box, oak } from "../look/shapes";
import { surface } from "../look/surface";
import type { Size } from "../movement/seats";

/** Up to the edge of the roof. */
const WALL = 3.1;
/** The middle of each wall, and if it goes from left to right. */
const sidesOf = ({ width, depth }: Size) =>
  [
    [0, -depth / 2, true],
    [0, depth / 2, true],
    [width / 2, 0, false],
    [-width / 2, 0, false],
  ] as const;

/** White walls, painted halfway up, with brick on the outside as the rest of the school. */
export function walls(group: THREE.Group, size: Size) {
  const plaster = new THREE.MeshStandardMaterial({ color: 0xe4e0d6, roughness: 0.92 });
  const paint = new THREE.MeshStandardMaterial({ color: 0x7fa6a3, roughness: 0.75 });
  const brick = surface("brick", 1.7, { bumps: "brick-bumps", color: 0xffc9b4 });
  const cap = oak(0xf6dcb6);
  const high = WALL;
  for (const [x, z, isAcross] of sidesOf(size)) {
    /** One layer of the wall, `at` metres out from the room. */
    const wall = (
      material: THREE.Material,
      thick: number,
      height: number,
      at: number,
      y = height / 2,
      longer = 0.5,
    ) =>
      box(
        group,
        material,
        isAcross ? [size.width + longer, height, thick] : [thick, height, size.depth + longer],
        [x + Math.sign(x) * at, y, z + Math.sign(z) * at],
      );
    wall(plaster, 0.12, high, 0.06, high / 2, 0.12);
    wall(brick, 0.13, high, 0.185);
    wall(cap, 0.29, 0.035, 0.12, high + 0.0175, 0.54);
    wall(paint, 0.012, Math.min(1.05, high - 0.02), -0.005, Math.min(1.05, high - 0.02) / 2, 0);
    wall(cap, 0.03, 0.09, -0.015, 0.055, 0);
  }
}

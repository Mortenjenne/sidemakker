import * as THREE from "three";
import { GROUND } from "../look/light";
import { joined, many, tube } from "../look/shapes";
import type { Site } from "./site";

/** The tall mast of crossed steel that carries the wires over the street. */
export function mast(site: Site) {
  const bars: THREE.BufferGeometry[] = [];
  for (const [a, b] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ] as const)
    bars.push(
      tube(
        [
          [a * 0.22, 0, b * 0.22],
          [a * 0.13, 13, b * 0.13],
        ],
        0.025,
        1,
      ),
    );
  for (let y = 0; y < 13; y += 0.55) {
    const w = 0.22 - y * 0.007;
    bars.push(
      tube(
        [
          [-w, y, -w],
          [w, y + 0.55, -w],
        ],
        0.014,
        1,
      ),
      tube(
        [
          [w, y, w],
          [-w, y + 0.55, w],
        ],
        0.014,
        1,
      ),
    );
  }
  many(
    site.group,
    joined(bars),
    new THREE.MeshStandardMaterial({ color: 0x5d625f, roughness: 0.6, metalness: 0.4 }),
    [[2.2, GROUND + 0.1, -32]],
  );
}

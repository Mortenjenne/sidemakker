import * as THREE from "three";
import { GROUND } from "../look/light";
import type { At } from "../look/shapes";
import { colouredBand } from "./materials";
import type { Site } from "./site";

/** The coloured band along the top of a wall. `turn` is 0 for the street and 1 for a side. */
export function band(site: Site, [x, y, z]: At, length: number, turn: 0 | 1, seed: number) {
  const { frame } = site.materials;
  const isSide = turn === 1;
  const at = (high: number, thick: number): At =>
    isSide ? [thick, high, length] : [length, high, thick];
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(length, 0.94, 0.12),
    colouredBand(length, seed),
  );
  mesh.position.set(x, GROUND + y, z);
  mesh.rotation.y = isSide ? Math.PI / 2 : Math.PI;
  mesh.castShadow = true;
  site.group.add(mesh);
  // Held by a pale metal edge above and below.
  for (const edge of [-0.5, 0.5])
    site.block(frame, at(0.07, 0.17), [x, y + edge - 0.035, z], frame);
}

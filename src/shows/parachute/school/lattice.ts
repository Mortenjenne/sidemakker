import * as THREE from "three";
import type { Site, Sized } from "./site";

/** An open box of bars that begins above the plates and ends well above the roof. */
export function lattice(site: Site) {
  const [left, right, front, back] = [16.6, 7.8, -5.1, -1.2];
  const [low, top] = [4.5, 9.5];
  const bars: Sized[] = [];
  for (let y = low; y < 7.2; y += 0.34)
    bars.push(
      [left - right, 0.1, 0.05, (left + right) / 2, y, front],
      [0.05, 0.1, back - front, right, y, (front + back) / 2],
    );
  for (let y = 7.4; y <= top; y += 0.52)
    bars.push(
      [left - right, 0.14, 0.07, (left + right) / 2, y, front],
      [0.07, 0.14, back - front, right, y, (front + back) / 2],
      [0.07, 0.14, back - front, left, y, (front + back) / 2],
    );
  for (let x = right; x <= left + 0.1; x += (left - right) / 4)
    bars.push([0.13, top - low, 0.13, x, (low + top) / 2, front]);
  for (const x of [left, right]) bars.push([0.13, top - low, 0.13, x, (low + top) / 2, back]);
  // Stairs from the balcony down into the yard, along the side of the house.
  for (let step = 0; step < 17; step++) {
    const [y, z] = [4.3 - step * 0.25, 3 + step * 0.32];
    bars.push([1.2, 0.05, 0.32, 7.5, y, z]);
    for (const x of [6.9, 8.1])
      bars.push([0.04, 1, 0.04, x, y + 0.5, z], [0.05, 0.05, 0.36, x, y + 1, z]);
  }
  site.many(site.materials.steel, bars);
  const mesh = new THREE.MeshStandardMaterial({
    color: 0x4a2820,
    roughness: 0.8,
    transparent: true,
    opacity: 0.42,
  });
  site.block(mesh, [left - right, 2.7, 0.02], [(left + right) / 2, low, front + 0.04], mesh);
}

import * as THREE from "three";
import { drawn, type Draw } from "../look/canvas";
import { box, joined, many, oak, steel, tube } from "../look/shapes";

/** Where, and how wide and high. */
const COUNTRIES = [
  [60, 40, 24, 20],
  [74, 84, 13, 24],
  [140, 36, 26, 14],
  [142, 72, 18, 26],
  [188, 42, 36, 20],
  [214, 94, 14, 9],
] as const;

function worldMap(draw: Draw) {
  draw.fillStyle = "#3f86b5";
  draw.fillRect(0, 0, 256, 128);
  draw.fillStyle = "#6fa35a";
  for (const [px, py, w, h] of COUNTRIES) {
    draw.beginPath();
    draw.ellipse(px, py, w, h, 0.3, 0, 7);
    draw.fill();
  }
}

/** How wide and deep the desk is. */
export const DESK = { width: 1.3, depth: 0.62 };

/** A desk and a globe, with the middle of the desk at this place. */
export function teachersCorner(group: THREE.Group, [x, z]: readonly [x: number, z: number]) {
  const wood = oak(0xf0cfa0);
  box(group, wood, [DESK.width, 0.035, DESK.depth], [x, 0.75, z]);
  box(group, wood, [0.4, 0.7, 0.55], [x - 0.42, 0.37, z]);
  many(
    group,
    joined([
      tube(
        [
          [0.58, 0, 0.26],
          [0.58, 0.74, 0.26],
        ],
        0.016,
        1,
      ),
      tube(
        [
          [0.58, 0, -0.26],
          [0.58, 0.74, -0.26],
        ],
        0.016,
        1,
      ),
    ]),
    steel(),
    [[x, 0, z]],
  );
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 16), drawn(256, 128, worldMap));
  globe.position.set(x + 0.42, 0.99, z);
  globe.rotation.z = 0.4;
  globe.castShadow = true;
  group.add(globe);
  many(
    group,
    tube(
      [
        [0.42, 0.77, 0],
        [0.42, 0.84, 0],
      ],
      0.02,
      1,
    ),
    steel(),
    [[x, 0, z]],
  );
}

import * as THREE from "three";
import { drawn, type Draw } from "../look/canvas";
import { box, joined, many, oak, steel, tube } from "../look/shapes";

/** The middle of the desk. */
const [X, Z] = [-2.9, -3.45];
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

/** A desk and a globe. */
export function teachersCorner(group: THREE.Group) {
  const wood = oak(0xf0cfa0);
  box(group, wood, [1.3, 0.035, 0.62], [X, 0.75, Z]);
  box(group, wood, [0.4, 0.7, 0.55], [X - 0.42, 0.37, Z]);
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
    [[X, 0, Z]],
  );
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 16), drawn(256, 128, worldMap));
  globe.position.set(X + 0.42, 0.99, Z);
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
    [[X, 0, Z]],
  );
}

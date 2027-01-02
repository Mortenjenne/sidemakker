import * as THREE from "three";
import { joined, tube } from "../look/shapes";

const wheelAt = (x: number) => new THREE.TorusGeometry(0.33, 0.02, 5, 18).translate(x, 0.35, 0);

/** One bicycle, seen from the side: two wheels, a frame, a saddle and handlebars. */
export function bicycle() {
  return joined([
    wheelAt(-0.52),
    wheelAt(0.52),
    tube(
      [
        [-0.52, 0.35, 0],
        [-0.12, 0.33, 0],
        [-0.24, 0.85, 0],
      ],
      0.018,
      4,
    ),
    tube(
      [
        [-0.12, 0.33, 0],
        [0.38, 0.8, 0],
        [-0.2, 0.74, 0],
      ],
      0.018,
      4,
    ),
    tube(
      [
        [0.52, 0.35, 0],
        [0.36, 1, 0],
      ],
      0.018,
      2,
    ),
    tube(
      [
        [0.3, 1.02, -0.26],
        [0.38, 1.02, 0],
        [0.3, 1.02, 0.26],
      ],
      0.014,
      6,
    ),
    new THREE.BoxGeometry(0.24, 0.05, 0.13).translate(-0.25, 0.88, 0),
  ]);
}

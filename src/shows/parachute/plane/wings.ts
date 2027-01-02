import * as THREE from "three";
import { engine } from "./engine";
import { wing, type Add, type Paints } from "./parts";

/** The wing lies on top of the cabin. The same on both sides. */
function wingAt(add: Add, side: number, { white, yellow, dark }: Paints) {
  const mirrored = (shape: THREE.BufferGeometry) => shape.scale(1, 1, side);
  const flat = { span: 15.5, root: 3.2, tip: 1.9, thick: 0.14, rise: 0.35 };
  add(mirrored(wing(flat)), white, [1.6, 3.95, 0]);
  add(mirrored(wing({ ...flat, span: 1.7, root: 1.95, tip: 1.65, rise: 0.05 })), yellow, [
    1.58,
    4.28,
    side * 13.85,
  ]);
  add(
    mirrored(wing({ span: 5.4, root: 2.1, tip: 1.2, thick: 0.1, sweep: 0.3 })),
    white,
    [-15, 3.95, 0],
  );
  // Two pairs of wheels on each side, half inside a rounded house.
  add(new THREE.SphereGeometry(1, 24, 14).scale(2.3, 0.55, 0.32), white, [-0.6, 0.15, side * 2.36]);
  for (const x of [-1.4, 0.2])
    add(new THREE.TorusGeometry(0.36, 0.19, 10, 22), dark, [x, -0.45, side * 2.4]);
}

/** Wings, wheels, tail and engines. Gives back the propellers. */
export function wings(add: Add, paints: Paints) {
  for (const n of [1, -1]) wingAt(add, n, paints);
  add(new THREE.TorusGeometry(0.26, 0.14, 10, 20), paints.dark, [8.1, -0.45, 0]);
  const fin = wing({ span: 4.6, root: 3.4, tip: 1.7, thick: 0.08, sweep: 1.5 }).rotateX(
    -Math.PI / 2,
  );
  add(fin, paints.yellow, [-14.2, 3.7, 0]);
  return [-8.2, -4.4, 4.4, 8.2].map((z) => engine(add, z, paints));
}

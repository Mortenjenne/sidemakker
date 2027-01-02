import * as THREE from "three";
import type { At } from "../look/shapes";
import { onRing } from "./body";
import { between, type Add, type Paints } from "./parts";

/** The floor with its rails, and the ribs of the body above it. */
function hull(add: Add, { dark, metal }: Paints) {
  const box = boxes(add);
  const floor = new THREE.MeshStandardMaterial({
    color: 0x3b4047,
    roughness: 0.85,
    metalness: 0.1,
  });
  box(12.2, 0.04, 3.1, floor, [-0.1, -0.02, 0]);
  for (const z of [-1.25, -0.35, 0.35, 1.25]) box(12, 0.02, 0.05, metal, [-0.1, 0.008, z]);
  for (let x = -5.9; x < 5.8; x += 0.55) box(0.05, 0.012, 2.9, dark, [x, 0.004, 0]);
  for (let x = -5.9; x <= 5.6; x += 1.15) {
    const ring = [x, 1.95, 1.82, 1.8] as const;
    const points = Array.from(
      { length: 41 },
      (_, i) => new THREE.Vector3(...onRing(ring, (-0.17 + (i / 40) * 1.34) * Math.PI)),
    );
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 50, 0.045, 6), dark);
  }
}

const boxes = (add: Add) => (w: number, h: number, d: number, material: THREE.Material, at: At) =>
  add(new THREE.BoxGeometry(w, h, d), material, at);

/** Folded seats of red webbing, as in every plane of this kind, and lamps and a cable above them. */
function benches(add: Add, { metal, yellow }: Paints) {
  const box = boxes(add);
  const web = new THREE.MeshStandardMaterial({ color: 0x9d3b26, roughness: 0.95 });
  const straps: THREE.BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    box(10.4, 0.05, 0.36, web, [0.1, 0.5, side * 1.62]);
    box(10.4, 0.5, 0.03, web, [0.1, 1.05, side * 1.83]);
    box(10.4, 0.04, 0.04, metal, [0.1, 0.5, side * 1.43]);
    for (let x = -5; x < 5.2; x += 0.8)
      straps.push(between([x, 0, side * 1.45], [x, 0.5, side * 1.45], 0.012));
    for (let x = -5; x < 5.2; x += 0.4)
      straps.push(between([x, 0.8, side * 1.81], [x, 1.32, side * 1.81], 0.008));
    // The cable over their heads.
    straps.push(between([-6, 2.16, side * 1.02], [5.4, 2.16, side * 1.02], 0.008));
    const tube = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 0.24, 0.13) });
    for (let x = -4.6; x < 5; x += 2.3) box(0.7, 0.03, 0.05, tube, [x, 3.02, side * 1.2]);
  }
  for (const strap of straps) add(strap, yellow);
}

/** Floor, ribs, seats along the walls, cables to hold on to, and nets in front of the far wall. */
export function cabin(add: Add, paints: Paints) {
  hull(add, paints);
  benches(add, paints);
  const { dark, yellow } = paints;
  add(new THREE.BoxGeometry(0.1, 3.4, 3.8), dark, [5.6, 1.7, 0]);
  for (let i = -5; i <= 5; i++) {
    add(between([5.5, 0.05, i * 0.3], [5.5, 3.2, i * 0.3], 0.008), yellow);
    add(between([5.5, 1.6 + i * 0.3, -1.6], [5.5, 1.6 + i * 0.3, 1.6], 0.008), yellow);
  }
}

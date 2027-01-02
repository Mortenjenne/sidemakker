import * as THREE from "three";
import { joined, many, type Place } from "../look/shapes";

/** What is seen from the side: how far forwards, and how high. */
type Outline = readonly (readonly [z: number, y: number])[];

/** Something seen from the side, `wide` metres thick, with its front towards +z. */
function sideways(outline: Outline, wide: number) {
  const shape = new THREE.Shape(outline.map(([z, y]) => new THREE.Vector2(-z, y)));
  return new THREE.ExtrudeGeometry(shape, { depth: wide, bevelEnabled: false, curveSegments: 4 })
    .rotateY(Math.PI / 2)
    .translate(-wide / 2, 0, 0);
}

const lamp = (x: number, z: number) => new THREE.BoxGeometry(0.3, 0.13, 0.04).translate(x, 0.68, z);

const COLOURS = [0xb9bcc0, 0x24282d, 0x7d2a26, 0x2f4a6b, 0xe4e2dc, 0x4b5157, 0x8a8f94, 0x2f5a4a];
const BODY: Outline = [
  [-1.95, 0.32],
  [2, 0.32],
  [2.05, 0.62],
  [1.85, 0.8],
  [0.85, 0.94],
  [-1.75, 0.98],
  [-2, 0.72],
];
const ROOF: Outline = [
  [-1.05, 1.42],
  [0.1, 1.42],
  [0.02, 1.48],
  [-1, 1.48],
];
const GLASS: Outline = [
  [-1.72, 0.96],
  [0.86, 0.92],
  [0.1, 1.42],
  [-1.05, 1.42],
];

/** How far out a car's shadow can be seen. */
const NEAR = 70;
const isNear = ([x, , z]: Place) => Math.hypot(x, z) < NEAR;

/** Small cars: a painted body and roof, dark windows, wheels, and lamps in front and behind. */
export function parked(group: THREE.Group, cars: readonly Place[]) {
  const paint = new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.3 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x11151a, roughness: 0.2, metalness: 0.2 });
  const body = sideways(BODY, 1.72);
  const roof = sideways(ROOF, 1.4);
  const glass = sideways(GLASS, 1.5);
  const wheels = [-1.22, 1.24].flatMap((z) =>
    [-0.78, 0.78].map((x) =>
      new THREE.CylinderGeometry(0.31, 0.31, 0.2, 10).rotateZ(Math.PI / 2).translate(x, 0.31, z),
    ),
  );
  const painted = joined([body, roof]);
  many(group, painted, paint, cars.filter(isNear), COLOURS);
  const far = cars.filter((car) => !isNear(car));
  many(group, painted, paint, far, COLOURS).castShadow = false;
  many(group, joined([glass, ...wheels]), dark, cars).castShadow = false;
  const red = new THREE.MeshStandardMaterial({ color: 0x8f1712, roughness: 0.4 });
  const clear = new THREE.MeshStandardMaterial({ color: 0xe9ecef, roughness: 0.2 });
  many(group, joined([lamp(-0.62, -2), lamp(0.62, -2)]), red, cars).castShadow = false;
  many(group, joined([lamp(-0.62, 2.03), lamp(0.62, 2.03)]), clear, cars).castShadow = false;
}

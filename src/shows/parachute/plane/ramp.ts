import * as THREE from "three";
import type { At } from "../look/shapes";
import { CABIN } from "../movement/plane-path";
import { HOLE } from "./body";
import type { Paints } from "./parts";

/** The ramp is the plane's own belly, and turns around its front edge. */
export function buildRamp({ metal, yellow }: Paints) {
  const ramp = new THREE.Group();
  ramp.position.set(CABIN.hinge, 0, 0);
  const long = CABIN.hinge - HOLE.from + 0.1;
  const plate = new THREE.MeshStandardMaterial({ color: 0x43484f, roughness: 0.7, metalness: 0.3 });
  const part = (w: number, h: number, d: number, material: THREE.Material, at: At) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(...at);
    ramp.add(mesh);
  };
  part(long, 0.1, HOLE.wide * 2 - 0.05, plate, [-long / 2, -0.05, 0]);
  for (let x = -0.3; x > -long; x -= 0.32) part(0.05, 0.02, 2.5, metal, [x, 0.01, 0]);
  for (const z of [-1, 1]) part(long, 0.14, 0.07, yellow, [-long / 2, 0.06, z * 1.42]);
  return ramp;
}

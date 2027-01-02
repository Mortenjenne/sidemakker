import * as THREE from "three";
import { GROUND } from "../look/light";
import { many, type Place } from "../look/shapes";

/** Old street lamps: a dark post and a warm globe. */
export function streetLamps(spots: readonly (readonly [x: number, z: number])[]) {
  const post = new THREE.CylinderGeometry(0.05, 0.11, 4.4, 6);
  const iron = new THREE.MeshStandardMaterial({ color: 0x1c2024, roughness: 0.6 });
  const warm = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xffc77d).multiplyScalar(3.2),
  });
  const group = new THREE.Group();
  const at = (y: number) => spots.map(([x, z]): Place => [x, GROUND + y, z]);
  many(group, post, iron, at(2.2));
  many(group, new THREE.IcosahedronGeometry(0.27, 1), warm, at(4.55)).castShadow = false;
  return group;
}

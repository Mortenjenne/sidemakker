// The jump plane: a wide propeller plane with a high wing and a ramp at the back that opens in the
// air. Its body is drawn as rings along its length, with a hole over the ramp. It flies along +x, and
// the cabin's floor is at height 0.
import * as THREE from "three";
import { CABIN } from "../movement/plane-path";
import { skin } from "./body";
import { cabin } from "./cabin";
import { daylightIn } from "./daylight";
import { painted } from "./paint";
import { paints, type Add } from "./parts";
import { buildRamp } from "./ramp";
import { signal } from "./signal";
import { wings } from "./wings";

/** The body from the outside, and a little smaller from the inside. */
function body(add: Add) {
  const { map } = painted(false);
  add(skin(0), new THREE.MeshStandardMaterial({ map, roughness: 0.3, metalness: 0.12 }));
  const lining = new THREE.MeshStandardMaterial({
    ...painted(true),
    emissive: 0xffffff,
    emissiveIntensity: 0.9,
    roughness: 0.9,
    side: THREE.BackSide,
  });
  add(skin(0.08, -16.4, 6.8), lining);
}

export function buildPlane() {
  const plane = new THREE.Group();
  const colours = paints();
  const add: Add = (shape, material, at = [0, 0, 0]) => {
    const mesh = new THREE.Mesh(shape, material);
    mesh.position.set(...at);
    plane.add(mesh);
    return mesh;
  };
  body(add);
  cabin(add, colours);
  const propellers = wings(add, colours);
  const ramp = buildRamp(colours);
  plane.add(ramp);
  const lamps = signal(add, plane, colours.dark);
  const beams = daylightIn(plane);
  return {
    group: plane,
    /** `open` lowers the ramp, `go` changes the lamp, from 0 to 1. It fades, because nothing here may flash. */
    set(open: number, go: number, time: number) {
      ramp.rotation.z = -0.4 + open * (0.4 + Math.atan(CABIN.slope));
      lamps(go);
      beams(open);
      for (const propeller of propellers) propeller.rotation.x = time * 37;
    },
  };
}

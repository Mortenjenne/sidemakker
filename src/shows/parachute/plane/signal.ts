import * as THREE from "three";
import type { Add } from "./parts";

/** The red and the green lamp by the ramp, and the light they throw into the cabin. */
export function signal(add: Add, plane: THREE.Group, dark: THREE.Material) {
  const pairs = [-1, 1].map((side) => {
    add(new THREE.BoxGeometry(0.1, 0.3, 0.6), dark, [-6, 2.72, side * 1.2]);
    return [-0.14, 0.14].map((z) => {
      const lamp = new THREE.MeshBasicMaterial();
      add(new THREE.SphereGeometry(0.1, 18, 12), lamp, [-5.95, 2.72, side * 1.2 + z]);
      return lamp;
    });
  });
  // Over their heads, so that light falls on helmets and shoulders and leaves the rest dark.
  const lights = [-3.6, 1.2].map((x) => {
    const light = new THREE.PointLight(0xff3322, 4.2, 9, 1.4);
    light.position.set(x, 2.3, 0);
    return light;
  });
  const faces = new THREE.PointLight(0xffd9b8, 3.2, 7, 1.6);
  faces.position.set(-6.6, 2.3, 0);
  plane.add(...lights, faces);
  return (go: number) => {
    for (const [red, green] of pairs) {
      red!.color.setRGB(2.4 * (1 - go) + 0.1, 0.06, 0.04);
      green!.color.setRGB(0.04 + go * 0.1, 0.1 + go * 2.2, 0.05 + go * 0.5);
    }
    for (const light of lights) light.color.setRGB(1 - go * 0.9, 0.2 + go * 0.8, 0.14 + go * 0.3);
  };
}

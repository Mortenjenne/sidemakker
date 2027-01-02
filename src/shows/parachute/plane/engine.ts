import * as THREE from "three";
import { turnedAlong, type Add, type Paints } from "./parts";

/** An engine under the wing. Its propeller is a blurred disc with a hint of blades. */
export function engine(add: Add, z: number, { white, yellow, dark }: Paints) {
  const house = turnedAlong([
    [-1.7, 0.02],
    [-1.2, 0.2],
    [-0.2, 0.36],
    [0.9, 0.36],
    [1.35, 0.27],
    [1.42, 0.2],
  ]);
  add(house.scale(1.35, 1.35, 1.35), white, [2.3, 3.45, z]);
  add(new THREE.TorusGeometry(0.27, 0.035, 8, 26).rotateY(Math.PI / 2), yellow, [4.1, 3.45, z]);
  const propeller = new THREE.Group();
  propeller.position.set(4.32, 3.45, z);
  propeller.scale.setScalar(1.35);
  const spinner = turnedAlong([
    [-0.08, 0.17],
    [0.1, 0.15],
    [0.3, 0.02],
  ]);
  propeller.add(new THREE.Mesh(spinner, yellow));
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(1.22, 48).rotateY(Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: 0x1b1e24,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  propeller.add(disc);
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 1.12, 0.12).translate(0, 0.62, 0),
      dark,
    );
    blade.rotation.x = (i / 3) * Math.PI * 2;
    propeller.add(blade);
  }
  add(new THREE.BufferGeometry(), dark).add(propeller);
  return propeller;
}

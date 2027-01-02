// What the jumpers wear on top of the suit.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

type Worn = {
  bone: "neck" | "chest";
  shape: THREE.BufferGeometry;
  roughness: number;
  metalness: number;
  color?: number;
  /** How much of the jumper's own colour it has. */
  own?: number;
};

/** Things worn on top. They are stiff, so each is drawn in one go for the whole class. */
export function gear(detail: number) {
  const round = detail * 6;
  const shell = new THREE.SphereGeometry(0.152, round, detail * 4).scale(0.93, 1.05, 1.08);
  const rim = new THREE.TorusGeometry(0.122, 0.013, 6, round).scale(1, 0.62, 1).rotateX(0.05);
  // A piece of a ball, wide enough to see to both sides.
  const visor = new THREE.SphereGeometry(0.149, round, detail * 3, 0.32, Math.PI - 0.64, 1.12, 0.82)
    .scale(0.95, 1, 1.12)
    .translate(0, 0.004, 0.004);
  const chin = new THREE.TorusGeometry(0.115, 0.03, 8, round, Math.PI)
    .rotateX(Math.PI / 2)
    .scale(1, 1.2, 1.12);
  const collar = new THREE.CylinderGeometry(0.066, 0.098, 0.12, round);
  const bag = new RoundedBoxGeometry(0.3, 0.42, 0.13, 3, 0.05);
  const flap = new RoundedBoxGeometry(0.24, 0.13, 0.05, 2, 0.02);
  const cloth = { roughness: 0.8, metalness: 0 };
  const paint = { roughness: 0.22, metalness: 0.05 };
  const worn: Worn[] = [
    { bone: "neck", shape: shell.translate(0, 0.15, 0.012), ...paint, own: 1 },
    {
      bone: "neck",
      shape: visor.translate(0, 0.15, 0.012),
      roughness: 0.04,
      metalness: 0.9,
      color: 0x2b2f3a,
    },
    {
      bone: "neck",
      shape: rim.translate(0, 0.158, 0.105),
      roughness: 0.5,
      metalness: 0,
      color: 0x14161a,
    },
    { bone: "neck", shape: chin.translate(0, 0.075, 0.012), ...paint, color: 0xf1f2f4 },
    { bone: "neck", shape: collar.translate(0, 0.02, 0.005), ...cloth, color: 0x17191d },
    { bone: "chest", shape: bag.translate(0, 0.07, -0.185), ...cloth, own: 0.62 },
    { bone: "chest", shape: flap.translate(0, 0.16, -0.25), ...cloth, color: 0x17191d },
  ];
  return worn.map(({ bone, shape, own, color = 0xffffff, ...look }) => ({
    bone,
    shape,
    own,
    material: new THREE.MeshStandardMaterial({ color, ...look }),
  }));
}

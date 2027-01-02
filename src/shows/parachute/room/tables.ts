import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { random } from "../look/random";
import { UP, V } from "../movement/curves";
import { joined, many, oak, steel, tube, type At, type Place } from "../look/shapes";

const TABLE = { width: 1.2, depth: 0.6, height: 0.72 };
const LEGS = { x: TABLE.width / 2 - 0.05, z: TABLE.depth / 2 - 0.05 };

const matt = () => new THREE.MeshStandardMaterial({ roughness: 0.7 });
const straight = (from: At, to: At, thick: number) => tube([from, to], thick, 1);

/** Four legs, and a frame that holds them together under the top. */
function steelFrame() {
  const { x: w, z: d } = LEGS;
  const { height } = TABLE;
  const under = height - 0.03;
  return joined([
    ...[-w, w].flatMap((x) => [-d, d].map((z) => straight([x, 0, z], [x, height, z], 0.016))),
    straight([-w, under, -d], [w, under, -d], 0.012),
    straight([-w, under, d], [w, under, d], 0.012),
    ...[-w, w].map((x) => straight([x, under, -d], [x, under, d], 0.012)),
  ]);
}

/** What a class leaves on its tables. */
function belongings(parent: THREE.Object3D, places: readonly Place[]) {
  const next = random(77);
  const on = (y: number, spread: number) =>
    places.flatMap(([x, , z, turn = 0]) =>
      [-1, 1].map((side): Place => {
        const along = side * (0.3 + next() * spread) - 0.04;
        const at = V(along, 0, -0.06 - next() * 0.14).applyAxisAngle(UP, turn);
        return [x + at.x, TABLE.height + y, z + at.z, turn + next() * 0.7 - 0.35];
      }),
    );
  const book = new RoundedBoxGeometry(0.16, 0.022, 0.22, 1, 0.004);
  many(
    parent,
    book,
    matt(),
    on(0.026, 0.05),
    [0xc8443a, 0x2f6f8f, 0xe8b93a, 0x4c8a5b, 0xe9e4d8, 0x7a4f8f],
  );
  const paper = new THREE.BoxGeometry(0.21, 0.002, 0.297);
  many(parent, paper, matt(), on(0.016, 0.16), [0xf4f1ea]);
  const pencil = new THREE.CylinderGeometry(0.004, 0.004, 0.17, 6).rotateX(Math.PI / 2);
  many(parent, pencil, matt(), on(0.021, 0.2), [0xe2572b, 0x2b6de2, 0x2e9e53, 0xf0c02e]);
}

/** Tables for two. */
export function tables(parent: THREE.Object3D, places: readonly Place[]) {
  const { width, depth, height } = TABLE;
  const top = new RoundedBoxGeometry(width, 0.028, depth, 2, 0.012).translate(0, height, 0);
  many(parent, top, oak(), places);
  many(parent, steelFrame(), steel(), places);
  belongings(parent, places);
}

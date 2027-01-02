import * as THREE from "three";
import { random } from "../look/random";
import { box, joined, many, oak, type Place } from "../look/shapes";

/** Low shelves full of books. */
export function shelves(
  parent: THREE.Object3D,
  [x, z]: readonly [x: number, z: number],
  length: number,
  turn: number,
) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = turn;
  parent.add(group);
  const wood = oak();
  for (const y of [0.05, 0.42, 0.8]) box(group, wood, [length, 0.025, 0.3], [0, y, 0]);
  const parts = Math.round(length / 0.8);
  for (let i = 0; i <= parts; i++)
    box(group, wood, [0.025, 0.78, 0.3], [(i / parts - 0.5) * length, 0.42, 0]);
  const next = random(53);
  const books: Place[] = [];
  for (const y of [0.065, 0.435])
    for (let at = -length / 2 + 0.05; at < length / 2 - 0.06; at += 0.03 + next() * 0.018) {
      if (next() > 0.14) books.push([at, y, 0.02, 0, 0.82 + next() * 0.35]);
      else at += 0.06;
    }
  const book = new THREE.BoxGeometry(0.03, 0.26, 0.19).translate(0, 0.13, 0);
  many(
    group,
    book,
    new THREE.MeshStandardMaterial({ roughness: 0.75 }),
    books,
    [0xb5463c, 0x3b6e8c, 0xd8a83c, 0x54805a, 0xe6dfd0, 0x6e4c80, 0x2d3440, 0xd97f4a, 0x8fb0b8],
  );
}

/** Potted plants: long leaves that bend outwards. */
export function plants(parent: THREE.Object3D, places: readonly Place[]) {
  const leaf = new THREE.PlaneGeometry(0.09, 0.5, 2, 6).translate(0, 0.25, 0);
  const points = leaf.getAttribute("position");
  for (let i = 0; i < points.count; i++) {
    const y = points.getY(i);
    const slim = Math.sin(Math.min(1, y / 0.5 + 0.12) * Math.PI) ** 0.7;
    points.setXYZ(i, points.getX(i) * slim, y - y * y * 0.55, y * y * 1.15);
  }
  leaf.computeVertexNormals();
  const leaves = Array.from({ length: 15 }, (_, i) =>
    leaf
      .clone()
      .scale(1, 0.7 + (i % 4) * 0.16, 0.8 + (i % 3) * 0.2)
      .rotateY(i * 2.4)
      .translate(0, 0.2, 0),
  );
  const green = new THREE.MeshStandardMaterial({
    color: 0x4f7d3e,
    roughness: 0.6,
    side: THREE.DoubleSide,
  });
  many(parent, joined(leaves), green, places);
  const pot = new THREE.CylinderGeometry(0.13, 0.095, 0.21, 18).translate(0, 0.105, 0);
  many(
    parent,
    pot,
    new THREE.MeshStandardMaterial({ roughness: 0.7 }),
    places,
    [0xb9674a, 0xe9e4d8, 0x3f5e6b],
  );
}

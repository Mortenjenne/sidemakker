// Shapes, and the same shape many times.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { V } from "../movement/curves";
import { surface } from "./surface";

/** Three numbers: a place in metres, or how wide, high and deep something is. */
export type At = readonly [x: number, y: number, z: number];
/** A place, how far around something is turned there, and how large it is. */
export type Place = readonly [x: number, y: number, z: number, round?: number, size?: number];

/** Several shapes as one. */
export function joined(shapes: readonly THREE.BufferGeometry[]) {
  return mergeGeometries(
    shapes.map((shape) => {
      const plain = shape.index ? shape.toNonIndexed() : shape;
      for (const name of Object.keys(plain.attributes))
        if (!["position", "normal", "uv"].includes(name)) plain.deleteAttribute(name);
      return plain;
    }),
  );
}

/** A bent steel tube through the given points. */
export const tube = (points: readonly At[], thick: number, pieces = 20) =>
  new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(
      points.map((at) => V(...at)),
      false,
      "catmullrom",
      0.08,
    ),
    pieces,
    thick,
    6,
  );

/** One shape at many places, drawn in one go. The colours take turns. */
export function many(
  parent: THREE.Object3D,
  shape: THREE.BufferGeometry,
  material: THREE.Material,
  places: readonly Place[],
  colours?: readonly THREE.ColorRepresentation[],
) {
  const mesh = new THREE.InstancedMesh(shape, material, places.length);
  const at = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  const up = V(0, 1, 0);
  places.forEach(([x, y, z, round = 0, size = 1], i) => {
    turn.setFromAxisAngle(up, round);
    mesh.setMatrixAt(i, at.compose(V(x, y, z), turn, V(size, size, size)));
    if (colours) mesh.setColorAt(i, new THREE.Color(colours[i % colours.length]!));
  });
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export const steel = () =>
  new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.28, metalness: 0.9 });
export const oak = (color = 0xfff4e2) => surface("oak", 1.1, { color, roughness: 0.55 });

/** One box that gives and gets shadows. */
export function box(
  parent: THREE.Object3D,
  material: THREE.Material,
  [w, h, d]: At,
  [x, y, z]: At,
) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

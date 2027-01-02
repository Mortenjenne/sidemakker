// The shapes that the plane is put together from.
import * as THREE from "three";
import type { At } from "../look/shapes";

type Wing = {
  span: number;
  /** How long it is from front to back, at the plane and at the end. */
  root: number;
  tip: number;
  thick: number;
  /** How far back and up it goes on the way out. */
  sweep?: number;
  rise?: number;
};

/** A wing or a tail plane: the section of a wing at the root, and a smaller one at the tip. */
export function wing({ span, root, tip, thick, sweep = 0, rise = 0 }: Wing) {
  const section: [along: number, up: number][] = [
    [0.5, 0],
    [0.44, 0.45],
    [0.3, 0.85],
    [0.1, 1],
    [-0.15, 0.8],
    [-0.5, 0.05],
    [-0.15, -0.25],
    [0.25, -0.38],
    [0.44, -0.28],
  ];
  const cuts = [0, 0.5, 0.93, 0.985, 1];
  const points: number[] = [];
  const faces: number[] = [];
  cuts.forEach((s, i) => {
    const chord = root + (tip - root) * s;
    // The last pieces round the tip off.
    const slim = i < 3 ? 1 : i === 3 ? 0.72 : 0.12;
    for (const [along, up] of section) {
      points.push(
        along * chord * (0.7 + 0.3 * slim) - sweep * s,
        up * thick * chord * slim + rise * s,
        span * s,
      );
    }
  });
  const n = section.length;
  for (let i = 0; i < cuts.length - 1; i++) {
    for (let j = 0; j < n; j++) {
      const [a, b] = [i * n + j, i * n + ((j + 1) % n)];
      faces.push(a, a + n, b, b, a + n, b + n);
    }
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}

/** A smooth body of rings around the x axis: [where, how thick] from back to front. */
export const turnedAlong = (outline: readonly (readonly [x: number, r: number])[]) =>
  new THREE.LatheGeometry(
    new THREE.SplineCurve(outline.map(([x, r]) => new THREE.Vector2(r, x))).getPoints(28),
    24,
  ).rotateZ(-Math.PI / 2);

/** A thin bar or a cable from one place to another. */
export function between(from: At, to: At, thick: number) {
  const [a, b] = [new THREE.Vector3(...from), new THREE.Vector3(...to)];
  const shape = new THREE.CylinderGeometry(thick, thick, a.distanceTo(b), 10).scale(2.2, 1, 1);
  const turn = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    b.clone().sub(a).normalize(),
  );
  return shape.applyQuaternion(turn).translate(...a.add(b).multiplyScalar(0.5).toArray());
}

const look = (color: number, roughness: number, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, side: THREE.DoubleSide });

export const paints = () => ({
  white: look(0xf3f3f0, 0.32, 0.1),
  yellow: look(0xffc400, 0.34, 0.05),
  dark: look(0x17191d, 0.6),
  metal: look(0xaab0b8, 0.3, 0.85),
});
export type Paints = ReturnType<typeof paints>;

/** Puts something on the plane. */
export type Add = (shape: THREE.BufferGeometry, material: THREE.Material, at?: At) => THREE.Mesh;

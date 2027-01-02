// All of these look towards +x, with the row along z and the middle of the house in (0, 0).
import * as THREE from "three";
import type { At } from "../look/shapes";
import { EAVES, GABLE, HALF, RIDGE, SIDE, WIDE } from "./measures";

type Corners = [At, At, At];
/** Where on the picture a place is. */
type Lay = (at: At) => [u: number, v: number];

/** Triangles from corners in metres. The picture is laid on by `lay`. */
function shaped(triangles: readonly Corners[], lay: Lay) {
  const shape = new THREE.BufferGeometry();
  const points = triangles.flat(2);
  shape.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  const uv = triangles.flat().flatMap((at) => lay(at));
  shape.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  shape.computeVertexNormals();
  return shape;
}
const square = (a: At, b: At, c: At, d: At): Corners[] => [
  [a, b, c],
  [a, c, d],
];

const onWall: Lay = ([, y, z]) => [0.5 - z / WIDE, y / EAVES];

/** The front, or the back turned around. */
export function wall(at: number, isBack: boolean, isMirrored: boolean) {
  const corners = square([at, 0, SIDE], [at, 0, -SIDE], [at, EAVES, -SIDE], [at, EAVES, SIDE]);
  const shape = shaped(corners, isMirrored ? ([x, y, z]) => onWall([x, y, -z]) : onWall);
  return isBack ? shape.rotateY(Math.PI) : shape;
}

export function gableWall() {
  const { wide, walls, point } = GABLE;
  const [x, s] = [HALF + 0.06, wide / 2];
  return shaped(
    [
      ...square([x, EAVES - 0.1, s], [x, EAVES - 0.1, -s], [x, walls, -s], [x, walls, s]),
      [
        [x, walls, s],
        [x, walls, -s],
        [x, point, 0],
      ],
    ],
    ([, y, z]) => [0.5 - z / wide, (y - EAVES) / (point - EAVES)],
  );
}

/** How far in the main roof is as high as this. */
const inside = (y: number) => HALF - ((y - EAVES) / (RIDGE - EAVES)) * HALF;

/** The two sides of the main roof, and a small roof over the gable that runs back into it. */
export function slates() {
  const [out, low] = [HALF + 0.28, EAVES - 0.22];
  const { wide, walls, point } = GABLE;
  const g = wide / 2 + 0.2;
  const f = HALF + 0.3;
  const w = walls - 0.2;
  return shaped(
    [
      ...square([out, low, SIDE], [out, low, -SIDE], [0, RIDGE, -SIDE], [0, RIDGE, SIDE]),
      ...square([-out, low, -SIDE], [-out, low, SIDE], [0, RIDGE, SIDE], [0, RIDGE, -SIDE]),
      ...square([f, w, g], [inside(w), w, g], [inside(point), point, 0], [f, point, 0]),
      ...square([inside(w), w, -g], [f, w, -g], [f, point, 0], [inside(point), point, 0]),
    ],
    ([x, y, z]) => [(z + (Math.abs(z) > 2 ? 0 : x)) / 2.4, (y + Math.abs(x) * 0.4) / 2.4],
  );
}

/** The sides of the gable, and white boards under the edge of its roof. */
export function gableSides() {
  const { wide, walls, point } = GABLE;
  const s = wide / 2;
  const inner = inside(walls);
  return shaped(
    [
      ...square([inner, EAVES, s], [HALF, EAVES, s], [HALF, walls, s], [inner, walls, s]),
      ...square([HALF, EAVES, -s], [inner, EAVES, -s], [inner, walls, -s], [HALF, walls, -s]),
      ...[1, -1].flatMap((side) => {
        const x = HALF + 0.31;
        const board = square(
          [x, walls - 0.2, side * (s + 0.2)],
          [x, point, 0],
          [x, point - 0.24, 0],
          [x, walls - 0.42, side * (s + 0.12)],
        );
        return side > 0 ? board.map(([a, b, c]): Corners => [a, c, b]) : board;
      }),
    ],
    () => [0, 0],
  );
}

/** The end of a row has a wall of its own up to the ridge. */
export function endWall() {
  const z = SIDE + 0.02;
  return shaped(
    [
      ...square([-HALF, 0, z], [HALF, 0, z], [HALF, EAVES, z], [-HALF, EAVES, z]),
      [
        [-HALF, EAVES, z],
        [HALF, EAVES, z],
        [0, RIDGE, z],
      ],
    ],
    ([x, y]) => [x / WIDE + 0.5, y / RIDGE],
  );
}

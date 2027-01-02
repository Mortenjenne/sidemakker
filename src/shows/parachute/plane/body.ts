import * as THREE from "three";
import { CABIN } from "../movement/plane-path";

/** The body seen from the front at one place: where along it, how wide and high, and its middle. */
type Ring = readonly [x: number, wide: number, high: number, middle: number];

/** The hole at the back: from where to where, how wide the ramp is to
 * each side, and how much of the ring is open, in radians to each side of the lowest point. */
export const HOLE = { from: -10.8, to: CABIN.hinge, wide: 1.6, round: 1.66 };

/** Where along the body, how wide and high it is there, and how high its middle lies. */
const BODY: readonly Ring[] = [
  [-16.4, 0.12, 0.3, 3.75],
  [-15.6, 0.3, 0.45, 3.65],
  [-13.6, 0.85, 0.8, 3.25],
  [-12, 1.35, 1.02, 2.92],
  [-10.8, 1.65, 1.16, 2.72],
  [-9.3, 1.88, 1.42, 2.42],
  [-7.8, 1.99, 1.66, 2.1],
  [-6.2, 2.05, 1.93, 1.8],
  [-3, 2.05, 1.93, 1.8],
  [2, 2.05, 1.93, 1.8],
  [5.4, 2.05, 1.93, 1.8],
  [6.8, 1.98, 1.84, 1.71],
  [8.2, 1.7, 1.5, 1.42],
  [9.4, 1.2, 1.02, 1.1],
  [10.2, 0.6, 0.55, 0.98],
  [10.6, 0.1, 0.1, 0.95],
];
/** Where the tail ends, and how long the whole plane is. */
export const [TAIL, LONG] = [BODY[0]![0], BODY.at(-1)![0] - BODY[0]![0]];
/** How many points there are around a ring. */
const ROUND = 72;

/** A point on a ring. Between a circle and a square, as the cabin of such a plane is. */
export function onRing([x, wide, high, middle]: Ring, turn: number): [number, number, number] {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const square = 2 / 3.1;
  const soft = (n: number) => Math.sign(n) * Math.abs(n) ** square;
  return [x, middle + soft(s) * high, soft(c) * wide];
}

/** More rings between the given ones, so that the body curves instead of bending. */
function rings(): Ring[] {
  const curve = new THREE.CatmullRomCurve3(BODY.map(([x, w, h]) => new THREE.Vector3(x, w, h)));
  const middle = new THREE.CatmullRomCurve3(BODY.map(([x, , , m]) => new THREE.Vector3(x, m, 0)));
  return BODY.flatMap((ring, i) => {
    const next = BODY[i + 1];
    if (!next) return [ring];
    const isCabin = ring[0] >= CABIN.hinge && next[0] <= 5.4;
    const steps = isCabin ? 1 : 5;
    const more = Array.from({ length: steps - 1 }, (_, k): Ring => {
      const at = (i + (k + 1) / steps) / (BODY.length - 1);
      const p = curve.getPoint(at);
      return [p.x, Math.max(0.02, p.y), Math.max(0.02, p.z), middle.getPoint(at).y];
    });
    return [ring, ...more];
  });
}

/** The skin. `inset` makes it smaller, for the inside of the cabin. */
export function skin(inset: number, from = -Infinity, to = Infinity) {
  const used = rings().filter(([x]) => x >= from && x <= to);
  const points: number[] = [];
  const uv: number[] = [];
  const faces: number[] = [];
  used.forEach((ring, i) => {
    const [x, wide, high, middle] = ring;
    for (let j = 0; j <= ROUND; j++) {
      points.push(...onRing([x, wide - inset, high - inset, middle], (j / ROUND) * Math.PI * 2));
      uv.push((x - TAIL) / LONG, j / ROUND);
    }
    if (i === 0) return;
    const before = used[i - 1]![0];
    for (let j = 0; j < ROUND; j++) {
      const a = (i - 1) * (ROUND + 1) + j;
      const b = i * (ROUND + 1) + j;
      // The same part of every ring, so that the edges are straight.
      const fromBelow = Math.abs(((j + 0.5) / ROUND) * Math.PI * 2 - Math.PI * 1.5);
      const isHole = before >= HOLE.from - 0.01 && x <= HOLE.to + 0.01 && fromBelow < HOLE.round;
      if (!isHole) faces.push(a, b, a + 1, b, b + 1, a + 1);
    }
  });
  const shape = new THREE.BufferGeometry();
  shape.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  shape.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}

// The parachutes.
import * as THREE from "three";
import { LINES } from "../movement/jump";

const CELLS = 9;
const DEPTH = 2.3;

/** A square parachute: an arch of air-filled cells, thick in front and thin behind. */
function canopyShape() {
  const points: number[] = [];
  const faces: number[] = [];
  const profile: [along: number, up: number][] = [
    [0.5, -0.02],
    [0.44, 0.2],
    [0.2, 0.3],
    [-0.2, 0.2],
    [-0.5, 0.02],
    [-0.2, -0.03],
    [0.2, -0.06],
  ];
  const STEPS = CELLS * 4;
  for (let i = 0; i <= STEPS; i++) {
    const side = i / STEPS - 0.5;
    const arch = side * 1.75;
    // Each cell bulges between its two seams.
    const puff = 0.72 + 0.28 * Math.abs(Math.sin((i / 4) * Math.PI));
    for (const [along, up] of profile) {
      const out = 3.2 + (up > 0 ? up * puff : up) * 1.0;
      points.push(
        Math.sin(arch) * out,
        Math.cos(arch) * out - 3.2,
        along * DEPTH * (1 - 0.28 * (side * 2) ** 2),
      );
    }
  }
  const ring = profile.length;
  for (let i = 0; i < STEPS; i++) {
    for (let j = 0; j < ring; j++) {
      const a = i * ring + j;
      const b = i * ring + ((j + 1) % ring);
      faces.push(a, b, a + ring, b, b + ring, a + ring);
    }
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  // Every other cell is a little darker.
  const shades: number[] = [];
  for (let i = 0; i <= STEPS; i++) {
    const shade = Math.floor(i / 4) % 2 ? 0.34 : 1;
    for (let j = 0; j < ring; j++) shades.push(shade, shade, shade);
  }
  shape.setAttribute("color", new THREE.Float32BufferAttribute(shades, 3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}

function lineShape() {
  const ends: number[] = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const arch = side * (0.1 + i * 0.19);
      for (const along of [0.36, -0.36]) {
        ends.push(side * 0.17, -LINES, 0);
        ends.push(Math.sin(arch) * 3.15, Math.cos(arch) * 3.15 - 3.2, along * DEPTH * 0.9);
      }
    }
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute("position", new THREE.Float32BufferAttribute(ends, 3));
  return shape;
}

export class Parachutes {
  readonly group = new THREE.Group();
  readonly #canopies: THREE.InstancedMesh;
  readonly #lines: readonly THREE.LineSegments[];
  readonly #at = new THREE.Matrix4();

  constructor(colours: readonly THREE.Color[]) {
    const cloth = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.6,
      side: THREE.DoubleSide,
    });
    this.#canopies = new THREE.InstancedMesh(canopyShape(), cloth, colours.length);
    this.#canopies.castShadow = true;
    this.#canopies.frustumCulled = false;
    colours.forEach((colour, i) => this.#canopies.setColorAt(i, colour));
    this.group.add(this.#canopies);

    const thread = new THREE.LineBasicMaterial({
      color: 0xf2ede4,
      transparent: true,
      opacity: 0.55,
    });
    const lines = lineShape();
    this.#lines = colours.map(() => {
      const line = new THREE.LineSegments(lines, thread);
      line.matrixAutoUpdate = false;
      line.frustumCulled = false;
      this.group.add(line);
      return line;
    });
  }

  /** `open` goes from 0, still in the bag, to 1. */
  place(i: number, position: THREE.Vector3, turn: THREE.Quaternion, open: number) {
    const isOut = open > 0.01;
    const line = this.#lines[i]!;
    line.visible = isOut;
    const size = isOut
      ? new THREE.Vector3(0.12 + 0.88 * open, 0.35 + 0.65 * open, 0.25 + 0.75 * open)
      : new THREE.Vector3(0, 0, 0);
    this.#at.compose(position, turn, size);
    this.#canopies.setMatrixAt(i, this.#at);
    line.matrix.copy(this.#at);
    line.matrixWorldNeedsUpdate = true;
  }

  done() {
    this.#canopies.instanceMatrix.needsUpdate = true;
  }
}

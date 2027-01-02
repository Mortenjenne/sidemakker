import * as THREE from "three";
import type { At } from "../look/shapes";
import type { Point } from "./map";

/** Triangles that share one material, each with its own colour. */
export class Pile {
  readonly #position: number[] = [];
  readonly #uv: number[] = [];
  readonly #colour: number[] = [];

  triangle(a: At, b: At, c: At, colour: THREE.Color, uvs: readonly number[] = [0, 0, 0, 0, 0, 0]) {
    this.#position.push(...a, ...b, ...c);
    this.#uv.push(...uvs);
    for (let i = 0; i < 3; i++) this.#colour.push(colour.r, colour.g, colour.b);
  }

  /** Low left, high left, high right, low right. */
  quad(
    a: At,
    b: At,
    c: At,
    d: At,
    colour: THREE.Color,
    [u0, v0, u1, v1]: readonly [number, number, number, number] = [0, 0, 0, 0],
  ) {
    this.triangle(a, b, c, colour, [u0, v0, u0, v1, u1, v1]);
    this.triangle(a, c, d, colour, [u0, v0, u1, v1, u1, v0]);
  }

  /** A flat piece with holes, seen from above. */
  flat(rings: readonly Point[][], y: number, colour: THREE.Color) {
    const shapes = rings.map((ring) => ring.map(([x, z]) => new THREE.Vector2(x, z)));
    const all = rings.flat();
    for (const face of THREE.ShapeUtils.triangulateShape(shapes[0]!, shapes.slice(1))) {
      const [a, b, c] = face.map((i) => all[i]!) as [Point, Point, Point];
      const isDown = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0;
      const at = ([x, z]: Point): At => [x, y, z];
      this.triangle(at(a), at(isDown ? c : b), at(isDown ? b : c), colour);
    }
  }

  mesh(material: THREE.Material) {
    const shape = new THREE.BufferGeometry();
    shape.setAttribute("position", new THREE.Float32BufferAttribute(this.#position, 3));
    shape.setAttribute("uv", new THREE.Float32BufferAttribute(this.#uv, 2));
    shape.setAttribute("color", new THREE.Float32BufferAttribute(this.#colour, 3));
    shape.computeVertexNormals();
    const mesh = new THREE.Mesh(shape, material);
    mesh.receiveShadow = true;
    return mesh;
  }
}

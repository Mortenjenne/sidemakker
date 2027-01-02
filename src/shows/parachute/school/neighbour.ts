import * as THREE from "three";
import { GROUND } from "../look/light";
import { bricks } from "./materials";
import type { Site, Sized } from "./site";

/** Its two ends, its front and back, and how high up the roof begins. */
const [FROM, TO, FRONT, BACK, EAVES] = [20.6, 40.4, -5, 7, 17];
const WIDE = TO - FROM;
const [X, Z] = [(FROM + TO) / 2, (FRONT + BACK) / 2];

/** The gable leans back twice towards the ridge, as a mansard roof does. */
const GABLE = [
  [FRONT, 0],
  [BACK, 0],
  [BACK, EAVES],
  [BACK - 1.7, EAVES + 3.2],
  [Z, EAVES + 4.3],
  [FRONT + 1.7, EAVES + 3.2],
  [FRONT, EAVES],
] as const;

/** An outline seen from the side, made `deep` metres thick. */
function solid(outline: readonly (readonly [z: number, y: number])[], deep: number) {
  const shape = new THREE.Shape(outline.map(([a, b]) => new THREE.Vector2(-a, b)));
  return new THREE.ExtrudeGeometry(shape, { depth: deep, bevelEnabled: false }).rotateY(
    Math.PI / 2,
  );
}

/** Seven windows on each of five floors, with stone around them. */
function windows(stone: Sized[]) {
  const panes: Sized[] = [];
  for (let i = 0; i < 7; i++)
    for (let floor = 0; floor < 5; floor++) {
      const [at, y] = [FROM + 1.9 + i * 2.7, 2 + floor * 3.2 + (floor ? 0.25 : 0)];
      panes.push([1.15, 1.95, 0.14, at, y, FRONT - 0.14]);
      stone.push(
        [1.6, 0.2, 0.24, at, y + 1.15, FRONT - 0.12],
        [1.5, 0.14, 0.24, at, y - 1.06, FRONT - 0.12],
      );
      if (floor === 2)
        stone.push(
          [1.2, 0.18, 0.24, at, y + 1.33, FRONT - 0.12],
          [0.6, 0.16, 0.24, at, y + 1.49, FRONT - 0.12],
        );
    }
  return panes;
}

/** The house next door: five floors with pale stone bands, and a bare white gable. */
export function neighbour(site: Site) {
  const stone = new THREE.MeshStandardMaterial({ color: 0xcfc3ab, roughness: 0.9 });
  site.block(bricks(1.7, 0.95, 0.75), [WIDE, EAVES, BACK - FRONT], [X, 0, Z]);
  site.block(stone, [WIDE, 3.9, 0.2], [X, 0, FRONT - 0.06], stone);
  const lines = [0, 1, 2, 3].flatMap((floor) =>
    [0, 1.05, 2.1].map((y): Sized => [WIDE, 0.16, 0.14, X, 4.6 + floor * 3.2 + y, FRONT - 0.04]),
  );
  lines.push([WIDE, 0.5, 0.7, X, EAVES - 0.1, FRONT - 0.2]);
  const panes = windows(lines);
  site.many(stone, lines);
  site.many(site.materials.lit, panes);

  const wall = new THREE.Mesh(solid(GABLE, 0.3).scale(1, 1.012, 1), site.materials.white);
  wall.position.set(FROM - 0.32, GROUND, 0);
  wall.castShadow = true;
  wall.receiveShadow = true;
  const slate = new THREE.MeshStandardMaterial({ color: 0x3f454d, roughness: 0.8 });
  const roof = new THREE.Mesh(solid(GABLE.slice(2), WIDE), slate);
  roof.position.set(FROM, GROUND, 0);
  site.group.add(wall, roof);
}

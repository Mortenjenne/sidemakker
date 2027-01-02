// The yard and the street: bicycles, a place to play, benches, a fence of posts and lamps.
import * as THREE from "three";
import { GROUND } from "../look/light";
import { random } from "../look/random";
import { joined, many, tube, type Place } from "../look/shapes";
import { surface } from "../look/surface";
import { streetLamps } from "../surroundings/street-lamps";
import { planted } from "../surroundings/trees";
import { bicycle } from "./bicycle";
import { mast } from "./mast";
import type { Site, Sized } from "./site";

function bicycles(site: Site, next: () => number) {
  const bikes: Place[] = [];
  const row = (x: number, z: number, count: number, turn: number) => {
    for (let i = 0; i < count; i++)
      if (next() > 0.13) bikes.push([x + i * 0.62, GROUND + 0.22, z, turn + (next() - 0.5) * 0.3]);
  };
  row(9, 35, 20, 0.2);
  row(-12, -51.5, 5, Math.PI / 2);
  row(6.9, -10.5, 6, 1.2);
  row(22, -29.6, 24, 0.1);
  many(
    site.group,
    bicycle(),
    new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.4 }),
    bikes,
    [0x20242a, 0xb23a30, 0x2f6f8f, 0xd9d4c8, 0x3f7d5a, 0x20242a, 0xe0a62e, 0x6e7c8c],
  );
}

/** Lines for a ball game, and the goal posts. */
function pitch(site: Site) {
  site.many(site.materials.white, [
    ...[10.5, 19.5].map((x) => [0.09, 0.012, 16, x, 0.215, 21] as const),
    ...[13, 21, 29].map((z) => [9, 0.012, 0.09, 15, 0.215, z] as const),
  ]);
  const goal = tube(
    [
      [-1.4, 0, 0],
      [-1.4, 2, 0],
      [1.4, 2, 0],
      [1.4, 0, 0],
    ],
    0.05,
    40,
  );
  many(site.group, goal, new THREE.MeshStandardMaterial({ color: 0xf0eee8, roughness: 0.5 }), [
    [15, GROUND + 0.2, 13],
    [15, GROUND + 0.2, 29],
  ]);
}

/** Table tennis, as in the photograph from inside, and benches around the trees. */
function tableAndBenches(site: Site) {
  const { white, steel } = site.materials;
  const top = new THREE.MeshStandardMaterial({ color: 0x2f6fa8, roughness: 0.6 });
  site.block(top, [2.74, 0.06, 1.52], [13, 0.93, 8], top);
  site.block(white, [0.02, 0.15, 1.7], [13, 0.99, 8], white);
  site.many(steel, [
    [0.1, 0.75, 1.2, 12, 0.57, 8],
    [0.1, 0.75, 1.2, 14, 0.57, 8],
  ]);
  const benches = [
    [18, 5],
    [18, 9],
    [20.5, 0],
  ] as const;
  const wood = surface("oak", 1.2);
  site.many(
    wood,
    benches.flatMap(([x, z]) => [
      [2.2, 0.07, 0.42, x, 0.68, z] as const,
      [0.08, 0.46, 0.36, x - 0.9, 0.43, z] as const,
      [0.08, 0.46, 0.36, x + 0.9, 0.43, z] as const,
    ]),
  );
}

/** A climbing frame: a net of ropes around a mast. */
function climbingFrame(site: Site) {
  const ropes: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 8; i++) {
    const [c, s] = [Math.cos((i * Math.PI) / 4) * 2.4, Math.sin((i * Math.PI) / 4) * 2.4];
    ropes.push(
      tube(
        [
          [0, 4.1, 0],
          [c, 0.1, s],
        ],
        0.025,
        1,
      ),
    );
  }
  for (const up of [0.25, 0.45, 0.65, 0.82]) {
    const round = Array.from({ length: 9 }, (_, i) => {
      const out = 2.4 * (1 - up);
      return [
        Math.cos((i * Math.PI) / 4) * out,
        4.1 * up,
        Math.sin((i * Math.PI) / 4) * out,
      ] as const;
    });
    ropes.push(tube(round, 0.02, 24));
  }
  ropes.push(new THREE.CylinderGeometry(0.07, 0.07, 4.4, 8).translate(0, 2.2, 0));
  const red = new THREE.MeshStandardMaterial({ color: 0xc8382c, roughness: 0.6 });
  many(site.group, joined(ropes), red, [[19, GROUND + 0.2, -5]]);
}

/** Short upright planks of uneven height along the walls, as a fence for the ivy. */
function fence(site: Site, next: () => number) {
  const planks: Sized[] = [];
  for (let x = -18; x < 5.6; x += 0.23) {
    if (next() < 0.16) continue;
    const high = 0.65 + next() * 0.5;
    planks.push([0.13, high, 0.06, x, 0.2 + high / 2, -29.5 - next() * 0.08]);
  }
  site.many(new THREE.MeshStandardMaterial({ color: 0x4a5350, roughness: 0.9 }), planks);
  const ivy: Place[] = [];
  for (let i = 0; i < 420; i++) {
    const stem = -2.4 - Math.floor(next() * 7) * 2.4;
    const up = next() ** 1.5 * 4;
    ivy.push([
      stem + (next() - 0.5) * (0.5 + up * 0.5),
      GROUND + 0.4 + up,
      -28.98,
      next() * 6,
      0.5 + next(),
    ]);
  }
  const leaf = new THREE.IcosahedronGeometry(0.13, 0).scale(1, 1, 0.4);
  many(
    site.group,
    leaf,
    new THREE.MeshStandardMaterial({ roughness: 0.9 }),
    ivy,
    [0x55663a, 0x6b7a45, 0x8a6a3a],
  );
}

export function yard(site: Site) {
  const next = random(61);
  bicycles(site, next);
  pitch(site);
  tableAndBenches(site);
  climbingFrame(site);
  fence(site, next);
  mast(site);
  site.group.add(
    planted(
      [
        [11.5, 3, 2.2],
        [20, 12, 2.6],
        [20.5, 26, 2.4],
        [12, 36, 2.6],
      ],
      true,
    ),
    streetLamps([
      [9.6, -11],
      [21.6, 3],
      [21.6, 20],
    ]),
  );
}

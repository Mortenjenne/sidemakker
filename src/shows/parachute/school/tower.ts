import * as THREE from "three";
import { GROUND } from "../look/light";
import { colouredBand } from "./materials";
import type { Size } from "../movement/seats";
import type { Site } from "./site";

/** The middle and the front of it, and how wide and long it is. */
const [X, FRONT, WIDE, LONG] = [-0.06, -4.4, 16.2, 37.6];
/** How high up the top floor and the roof are. */
const [ATTIC, HIGH] = [-GROUND - 0.05, 19.7];
const [SIDE, MIDDLE] = [WIDE / 2, FRONT + LONG / 2];

/** Four walls, and a top floor that goes all the way around the open classroom. */
function walls(site: Site, room: Size) {
  const { redBrick } = site.materials;
  site.block(redBrick, [WIDE, ATTIC, LONG], [X, 0, MIDDLE]);
  const [left, right, back] = [-room.width / 2 - 0.3, room.width / 2 + 0.3, room.depth - 3.7];
  const up = HIGH - ATTIC;
  site.block(redBrick, [right - left, up, 0.12], [0, ATTIC, FRONT + 0.06]);
  site.block(redBrick, [left - X + SIDE, up, LONG], [(left + X - SIDE) / 2, ATTIC, MIDDLE]);
  site.block(redBrick, [X + SIDE - right, up, LONG], [(X + SIDE + right) / 2, ATTIC, MIDDLE]);
  const rest = FRONT + LONG - back;
  site.block(redBrick, [right - left + 0.2, up, rest], [0, ATTIC, back + rest / 2]);
}

/** A wide ledge under the top floor, and a thin edge along the roof. */
function ledges(site: Site) {
  const { deepBrick } = site.materials;
  const ledge = (out: number, thick: number, y: number) => {
    const [w, d] = [WIDE + out * 2, LONG + out * 2];
    for (const end of [-1, 1]) {
      site.block(
        deepBrick,
        [w, thick, out + 0.05],
        [X, y, MIDDLE + (end * (d - out)) / 2],
        deepBrick,
      );
      site.block(
        deepBrick,
        [out + 0.05, thick, d],
        [X + (end * (w - out)) / 2, y, MIDDLE],
        deepBrick,
      );
    }
  };
  ledge(0.38, 0.3, 17.2);
  ledge(0.22, 0.25, 16.9);
  ledge(0.2, 0.2, HIGH - 0.12);
  ledge(0.07, 0.16, 13);
  ledge(0.07, 0.16, 5.5);
}

/** Pipes, chimneys and windows in the roof behind the classroom. */
function onTheRoof(site: Site) {
  const { redBrick, frame, lit } = site.materials;
  site.block(redBrick, [1.4, 1.5, 0.9], [X + 1.6, HIGH, 7.5]);
  site.block(redBrick, [1.2, 1.3, 0.8], [X - 5, HIGH, 20]);
  site.block(frame, [2.6, 1.1, 1.8], [X + 4.6, HIGH, 16], frame);
  site.block(frame, [0.5, 0.9, 0.5], [X - 6, HIGH, 9], frame);
  const roofLights = [12, 19, 26].flatMap((z) => [
    [1.6, 0.35, 2.6, X - 2.4, HIGH + 0.15, z] as const,
    [1.6, 0.35, 2.6, X + 1.6, HIGH + 0.15, z + 1.5] as const,
  ]);
  site.many(frame, roofLights);
  site.many(
    lit,
    roofLights.map(([w, h, d, ...at]) => [w - 0.3, h + 0.05, d - 0.3, ...at] as const),
  );
}

/** Towards the street: one row of windows with a raised frame, and a small point on each side. */
function front(site: Site) {
  const { deepBrick, lit } = site.materials;
  const floors = [7.6, 11.3, 14.9];
  site.many(deepBrick, [
    [0.5, 12.6, 0.3, X - 2.2, 6.7, FRONT - 0.12],
    [0.5, 12.6, 0.3, X + 2.2, 6.7, FRONT - 0.12],
    ...[-2.2, 2.2].flatMap((at) => [
      [0.8, 0.5, 0.4, X + at, 13, FRONT - 0.14] as const,
      [0.35, 0.5, 0.36, X + at, 13.45, FRONT - 0.13] as const,
    ]),
    ...[-1, 1].map((end) => [0.7, 16.9, 0.2, X + end * (SIDE - 0.35), 8.45, FRONT - 0.08] as const),
    ...floors.map((y) => [2.3, 0.2, 0.34, X, y - 1.35, FRONT - 0.12] as const),
    ...floors.map((y) => [2.3, 0.22, 0.3, X, y + 1.32, FRONT - 0.1] as const),
  ]);
  site.many(lit, [
    [1.75, 2.4, 0.12, X, 7.6, FRONT - 0.02],
    [1.75, 2.4, 0.12, X, 11.3, FRONT - 0.02],
    [1.25, 2.2, 0.12, X, 14.9, FRONT - 0.02],
    ...[-3.6, 0, 3.6].map((at) => [1.15, 1.25, 0.12, X + at, 18.4, FRONT - 0.02] as const),
  ]);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.95, 0.1), colouredBand(9, 43));
  stripe.position.set(X + 5.1, GROUND + 10.9, FRONT - 0.05);
  site.group.add(stripe);
}

/** The long sides are what one would expect of an old factory. */
const sides = (site: Site) =>
  site.many(
    site.materials.lit,
    [-1, 1].flatMap((end) =>
      Array.from({ length: 60 }, (_, i) => {
        const isBelow = i < 48;
        const y = isBelow ? 2.4 + Math.floor(i / 12) * 3.9 : 18.4;
        const z = FRONT + 2 + (i % 12) * 3.06;
        return [0.12, isBelow ? 2.2 : 1.25, 1.45, X + end * (SIDE + 0.02), y, z] as const;
      }),
    ),
  );

/** The tall building. Its narrow end is towards the street, nearly without windows. */
export function tower(site: Site, room: Size) {
  walls(site, room);
  ledges(site);
  onTheRoof(site);
  front(site);
  sides(site);
}

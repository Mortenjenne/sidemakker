import * as THREE from "three";
import { random } from "../look/random";
import { lattice } from "./lattice";
import { oldBricks, picture } from "./materials";
import type { Site } from "./site";

const HOUSE = { from: 8.2, to: 20.4, front: -4.2, back: 9 };
const WIDE = HOUSE.to - HOUSE.from;
const X = (HOUSE.from + HOUSE.to) / 2;

/** A row of large panes, each about 1.4 metres wide. */
const panes = (from: number, to: number, low: number, high: number, at: number) => {
  const count = Math.max(1, Math.round((to - from) / 1.4));
  return Array.from({ length: count }, (_, i) => {
    const one = (to - from) / count;
    return [one - 0.1, high - low, 0.12, from + (i + 0.5) * one, (low + high) / 2, at] as const;
  });
};

/** Plates of rusty steel. */
const rust = () =>
  new THREE.MeshStandardMaterial({
    map: picture(512, 256, (draw) => {
      draw.fillStyle = "#4a2820";
      draw.fillRect(0, 0, 512, 256);
      const next = random(71);
      for (let i = 0; i < 500; i++) {
        draw.fillStyle = `rgb(${90 + next() * 50} ${40 + next() * 25} 25 / 10%)`;
        draw.fillRect(next() * 512, next() * 256, 3 + next() * 30, 2 + next() * 40);
      }
      draw.fillStyle = "#1d0f0c";
      for (let n = 0; n < 8; n++) draw.fillRect(n * 64, 0, 2, 256);
      for (let n = 0; n < 3; n++) draw.fillRect(0, n * 85, 512, 2);
    }),
    roughness: 0.75,
  });

/** The plates around the ground floor, with a window and the way in on the right. */
function screen(site: Site) {
  const { steel } = site.materials;
  const plates = rust();
  for (const [left, right, [high, low]] of [
    [HOUSE.to, 18, [4.5, 0]],
    [18, 15.6, [1, 0]],
    [18, 15.6, [1.4, 3.1]],
    [15.6, 11.4, [4.5, 0]],
    [11.4, HOUSE.from - 0.5, [0.75, 3.75]],
  ] as const) {
    site.block(plates, [left - right, high, 0.12], [(left + right) / 2, low, -5.05], plates);
  }
  site.block(plates, [0.12, 4.5, 0.9], [HOUSE.to - 0.06, 0, -4.6], plates);
  site.block(plates, [0.12, 0.75, 8], [HOUSE.from - 0.5, 3.75, -1], plates);
  site.block(steel, [WIDE + 0.5, 0.14, 1], [X - 0.25, 4.4, -4.6], steel);
  site.block(steel, [1.4, 0.14, 8], [HOUSE.from - 0.1, 4.4, -1], steel);
}

/** The newer house: steel plates around the ground floor, old bricks and large panes above. */
export function newHouse(site: Site) {
  const { front, back } = HOUSE;
  site.block(oldBricks(), [WIDE, 7.8, back - front], [X, 0, (front + back) / 2]);
  screen(site);
  site.many(site.materials.glass, [
    ...panes(16.4, 19.9, 4.9, 7.1, front - 0.02),
    ...panes(10.2, 13, 4.9, 7.1, front - 0.02),
    ...panes(15.7, 17.9, 1.1, 3, front - 0.02),
    ...panes(8.7, 11.3, 0.3, 3.4, front - 0.02),
    ...panes(8.7, 19.9, 0.3, 3.5, back + 0.02),
    ...panes(8.7, 19.9, 4.3, 7.1, back + 0.02),
  ]);
  lattice(site);
}

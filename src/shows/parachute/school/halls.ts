import * as THREE from "three";
import { band } from "./band";
import type { Site, Sized } from "./site";

const HALL = { from: -14.1, to: -1.2, front: -28.9, back: -8.2, high: 5.75 };

/** The low wing by the gate, and the lower house that joins it to the tall building. */
function wing(site: Site) {
  const { redBrick, flatRoof } = site.materials;
  site.block(redBrick, [7, 2.2, 20.6], [2.45, 0, -18.45]);
  site.block(flatRoof, [6.8, 0.75, 20.4], [2.45, 2.2, -18.45]);
  band(site, [2.45, 2.65, -28.8], 7.15, 0, 29);
  band(site, [5.99, 2.65, -18.45], 20.7, 1, 31);
  site.block(redBrick, [13.2, 3.1, 3.8], [-0.7, 0, -6.3]);
}

/** The hall beside it, with its row of upright ribs. */
function hall(site: Site) {
  const { redBrick, flatRoof, lit, frame } = site.materials;
  const [wide, deep] = [HALL.to - HALL.from, HALL.back - HALL.front];
  const [x, z] = [(HALL.from + HALL.to) / 2, (HALL.front + HALL.back) / 2];
  site.block(redBrick, [wide - 0.7, HALL.high, deep], [x - 0.35, 0, z]);
  site.block(flatRoof, [wide - 0.5, 0.85, deep - 0.3], [x - 0.25, HALL.high, z]);
  site.block(redBrick, [0.7, HALL.high, 2.2], [HALL.to - 0.35, 0, HALL.front + 1.1]);
  site.block(redBrick, [3.9, HALL.high, 10.6], [-16.05, 0, -23.6]);
  site.block(flatRoof, [3.7, 0.85, 10.4], [-16.05, HALL.high, -23.6]);
  band(site, [x - 1.95, HALL.high + 0.5, HALL.front - 0.05], wide + 4, 0, 37);
  band(site, [HALL.to + 0.05, HALL.high + 0.5, z], deep, 1, 41);
  // Between the ribs there is dark glass, set back from the wall.
  const glass = new THREE.MeshStandardMaterial({
    color: 0x1a2028,
    emissive: 0xffb765,
    emissiveIntensity: 0.25,
    roughness: 0.1,
    metalness: 0.4,
  });
  site.block(glass, [0.1, 2.5, deep - 2.4], [HALL.to - 0.6, 3.2, z + 1.1], glass);
  const ribs: Sized[] = [];
  for (let at = HALL.front + 2.7; at < HALL.back; at += 1.1)
    ribs.push([0.75, 2.6, 0.42, HALL.to - 0.36, HALL.high - 1.3, at]);
  site.many(redBrick, ribs);
  const lights = [-25, -20, -15];
  site.many(
    frame,
    lights.map((at) => [4.2, 0.5, 2.2, x, 6.8, at]),
  );
  site.many(
    lit,
    lights.map((at) => [3.8, 0.56, 1.8, x, 6.8, at]),
  );
}

export function halls(site: Site) {
  wing(site);
  hall(site);
}

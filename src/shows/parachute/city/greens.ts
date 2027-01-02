import * as THREE from "three";
import { GROUND } from "../look/light";
import { random } from "../look/random";
import { surface } from "../look/surface";
import type { Detail } from "../detail";
import { planted, type Tree } from "../surroundings/trees";
import { points, type AreaMap, type Point } from "./map";
import { Pile } from "./pile";
import { layer } from "./roads";

/** Is a place inside this outline? */
function isInside(ring: readonly Point[], x: number, z: number) {
  let inside = false;
  ring.forEach(([ax, az], i) => {
    const [bx, bz] = ring.at(i - 1)!;
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
  });
  return inside;
}

/** Parks, churchyards and strips of grass, with more trees than the map knows of. */
export function greens(map: AreaMap, detail: Detail) {
  const next = random(8);
  const grass = new Pile();
  const spots: Tree[] = [];
  for (const flat of map.green) {
    const rings = flat.map(points);
    const [edge, ...holes] = rings as [Point[], ...Point[][]];
    const light = 0.8 + next() * 0.35;
    grass.flat(rings, GROUND + 0.05, new THREE.Color(0.8 * light, 0.95 * light, 0.5 * light));
    const xs = edge.map(([x]) => x);
    const zs = edge.map(([, z]) => z);
    const [left, top] = [Math.min(...xs), Math.min(...zs)];
    const [wide, deep] = [Math.max(...xs) - left, Math.max(...zs) - top];
    for (let n = 0; n < (wide * deep) / 260; n++) {
      const [x, z] = [left + next() * wide, top + next() * deep];
      const isIn = isInside(edge, x, z) && !holes.some((ring) => isInside(ring, x, z));
      if (isIn && Math.hypot(x, z) < detail.reach) spots.push([x, z, 2.2 + next() * 1.6]);
    }
  }
  const lawn = surface("asphalt", 7, { color: 0x86a04c, ...layer(1) });
  return { lawns: grass.mesh(lawn), spots };
}

// The view from the lake to the school is kept open.
const isInTheWay = ([x, z]: Point) => x > -16 && x < 26 && z > -62 && z < -28;

/** The trees on the map, and those that the parks were given. */
export function trees(map: AreaMap, detail: Detail, more: readonly Tree[]) {
  const mapped = points(map.trees).filter((spot) => !isInTheWay(spot));
  const near = mapped.filter(([x, z]) => Math.hypot(x, z) < 190).map(([x, z]): Tree => [x, z, 3.3]);
  const far = mapped.filter(([x, z]) => {
    const away = Math.hypot(x, z);
    return away >= 190 && away < detail.reach;
  });
  const others = [...far.map(([x, z]): Tree => [x, z, 3.2]), ...more];
  // With fewer trees, those that are left are spread over the whole area.
  const every = Math.max(1, others.length / detail.trees);
  const kept = others.filter((_, i) => Math.floor(i / every) !== Math.floor((i - 1) / every));
  return new THREE.Group().add(planted(near, true), planted(kept));
}

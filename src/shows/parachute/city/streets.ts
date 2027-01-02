import * as THREE from "three";
import { GROUND } from "../look/light";
import { random } from "../look/random";
import { many, type Place } from "../look/shapes";
import { surface } from "../look/surface";
import type { Detail } from "../detail";
import { streetLamps } from "../surroundings/street-lamps";
import { parked } from "./cars";
import { points, type AreaMap, type Point } from "./map";
import { Pile } from "./pile";
import { along, layer, ribbon } from "./roads";

/** The street in front of the school is drawn by hand, with nothing parked in the way. */
const atSchool = (x: number, z: number) => Math.abs(x) < 34 && z > -60 && z < 36;

/** Lamps on alternating sides of a street. */
const lampsAlong = (line: readonly Point[], wide: number) =>
  along(line, 27)
    .map(({ x, z, dx, dz }, i): Point => {
      const side = (i % 2 ? 1 : -1) * (wide / 2 + 0.7);
      return [x + dz * side, z - dx * side];
    })
    .filter(([x, z]) => !atSchool(x, z));

/** Cars at both kerbs, with some empty places between them. */
function carsAlong(line: readonly Point[], wide: number, next: () => number) {
  const cars: Place[] = [];
  for (const side of [-1, 1])
    for (const { x, z, dx, dz } of along(line, 5.6, 9)) {
      const [cx, cz] = [x + dz * side * (wide / 2 - 0.95), z - dx * side * (wide / 2 - 0.95)];
      if (next() < 0.55 && !atSchool(cx, cz))
        cars.push([cx, GROUND + 0.14, cz, Math.atan2(dx, dz) + (side > 0 ? 0 : Math.PI)]);
    }
  return cars;
}

export function streets(map: AreaMap, detail: Detail) {
  const next = random(12);
  const pavements = new Pile();
  const roads = new Pile();
  const grey = new THREE.Color(0.8, 0.78, 0.76);
  const dark = new THREE.Color(0.8, 0.8, 0.84);
  const gravel = new THREE.Color(1.1, 0.95, 0.76);
  const marks: Place[] = [];
  const lamps: Point[] = [];
  const cars: Place[] = [];
  for (const [w, ...flat] of map.roads) {
    const wide = w / 10;
    const line = points(flat);
    if (wide < 3) {
      ribbon(pavements, line, wide, GROUND + 0.09, gravel);
      continue;
    }
    ribbon(pavements, line, wide + 5, GROUND + 0.08, grey);
    ribbon(roads, line, wide, GROUND + 0.12, dark);
    if (Math.hypot(...line[0]!) > detail.dormers + 150) continue;
    if (wide > 7)
      for (const { x, z, dx, dz } of along(line, 9))
        marks.push([x, GROUND + 0.16, z, Math.atan2(dx, dz)]);
    if (wide < 6) continue;
    lamps.push(...lampsAlong(line, wide));
    cars.push(...carsAlong(line, wide, next));
  }
  const group = new THREE.Group();
  group.add(
    pavements.mesh(surface("pavement", 3, layer(2))),
    roads.mesh(surface("asphalt", 5, layer(3))),
    streetLamps(lamps),
  );
  const white = new THREE.MeshStandardMaterial({ color: 0xd8d5cc, roughness: 0.9 });
  many(group, new THREE.BoxGeometry(0.14, 0.02, 3), white, marks).castShadow = false;
  parked(group, cars);
  return group;
}

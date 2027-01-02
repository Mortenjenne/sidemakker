// The real streets, lakes, trees and houses around the school, from OpenStreetMap. The map says where
// everything is and often how many floors a house has. The colours, windows and roofs are our own.
import * as THREE from "three";
import { GROUND } from "../look/light";
import { surface } from "../look/surface";
import type { Detail } from "../detail";
import { buildRows } from "../rows/rows";
import { water } from "../surroundings/water";
import { greens, trees } from "./greens";
import { houses } from "./houses";
import { points, type AreaMap } from "./map";
import { Pile } from "./pile";
import { layer, ribbon } from "./roads";
import { streets } from "./streets";

export function buildArea(map: AreaMap, detail: Detail) {
  const time = { value: 0 };
  const group = new THREE.Group();
  const { lawns, spots } = greens(map, detail);
  const lake = new Pile();
  const bank = new Pile();
  const white = new THREE.Color(1, 1, 1);
  for (const flat of map.water) {
    const rings = flat.map(points);
    lake.flat(rings, GROUND + 0.14, white);
    // Islands and banks end in a low stone edge.
    for (const ring of rings)
      ribbon(bank, [...ring, ring[0]!], 1.3, GROUND + 0.24, new THREE.Color(0.9, 0.86, 0.8));
  }
  group.add(
    lawns,
    lake.mesh(water(time)),
    bank.mesh(surface("pavement", 2, layer(8))),
    houses(map, detail),
    streets(map, detail),
    trees(map, detail, spots),
    buildRows(map.rows, detail),
  );
  return { group, time };
}

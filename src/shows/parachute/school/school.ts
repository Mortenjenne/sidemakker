// The school beside the lake, modelled on photographs taken from the street, on the outlines that
// OpenStreetMap has of its houses: a tall factory-like brick building at the back of the yard, a low
// wing and a hall with coloured bands along the top, and a newer house of old bricks behind a screen
// of rusty steel. The classroom is at the top of the tall building, and the roof above it is open.
// The street and the lake are at -z. Everything is in metres.
import * as THREE from "three";
import { GROUND } from "../look/light";
import { surface } from "../look/surface";
import type { Size } from "../movement/seats";
import { halls } from "./halls";
import { bricks } from "./materials";
import { neighbour } from "./neighbour";
import { newHouse } from "./new-house";
import { Site } from "./site";
import { tower } from "./tower";
import { yard } from "./yard";

/** The rest of the flats next door, around the yard. */
function flatsAround(site: Site) {
  const flats = bricks(0.95, 0.85, 0.7);
  site.block(flats, [11.5, 16.5, 19], [34.6, 0, -4.6]);
  site.block(flats, [17, 16.5, 12], [32, 0, 11.8]);
  const panes = Array.from({ length: 50 }, (_, i) => {
    const y = 2.2 + Math.floor(i / 10) * 3.25;
    const n = i % 10;
    return n < 6
      ? ([0.12, 1.7, 1.1, 28.82, y, -12.6 + n * 3] as const)
      : ([0.12, 1.7, 1.1, 23.47, y, 7.2 + (n - 6) * 3] as const);
  });
  site.many(site.materials.lit, panes);
}

export function buildSchool(materials: Site["materials"], room: Size) {
  const site = new Site(new THREE.Group(), materials);
  const paving = surface("pavement", 2.4);
  site.block(paving, [41, 0.2, 66], [2.6, 0, 3.6], paving);
  halls(site);
  tower(site, room);
  site.moved(newHouse, [5.72, GROUND * (1 - 0.833), -22.98], 0, [0.705, 0.833, 1.1]);
  // The street turns a little here, and the flats next door follow it.
  site.moved(
    (inner) => {
      neighbour(inner);
      inner.group.position.set(-20.6, 0, 5);
    },
    [20.4, 0, -26.6],
    -0.16,
  );
  flatsAround(site);
  yard(site);
  return site.group;
}

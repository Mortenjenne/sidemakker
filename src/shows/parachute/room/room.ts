// The classroom the jumpers land in, at the top of the tall building, with the roof open. Its size and
// its tables are those of the plan. The rest is there to look nice, and gives way for the tables.
import * as THREE from "three";
import type { Place } from "../look/shapes";
import { surface } from "../look/surface";
import { SEAT_HEIGHT, seatOf, sizeOf, topOf, turnOf, type Plan } from "../movement/seats";
import { board } from "./board";
import { chairs } from "./chairs";
import { onTheWalls } from "./drawings";
import { freeSpace, longestRun } from "./free-space";
import { plants, shelves } from "./shelves-and-plants";
import { tables } from "./tables";
import { DESK, teachersCorner } from "./teachers-corner";
import { walls } from "./walls";

/** Tables and chairs, exactly as the teacher has put them. */
function furniture(group: THREE.Group, plan: Plan) {
  const tops = plan.tables.map((table): Place => {
    const { x, z } = topOf(plan.room, table);
    return [x, 0, z, turnOf(table)];
  });
  tables(group, tops);
  const seats = plan.tables.flatMap((table) =>
    [0, 1].map((side): Place => {
      const { x, z } = seatOf(plan.room, table, side);
      return [x, 0, z, turnOf(table)];
    }),
  );
  chairs(group, seats, SEAT_HEIGHT);
}

/** A desk by the board, a shelf along the wall with the windows, and plants in the corners. */
function decoration(group: THREE.Group, plan: Plan) {
  const { width, depth } = sizeOf(plan.room);
  const isFree = freeSpace(plan);
  const [left, front] = [-width / 2, -depth / 2];

  const z = front + DESK.depth / 2 + 0.03;
  const desk = [left + 1, -left - 1].find((x) =>
    isFree({ x, z, wide: DESK.width, deep: DESK.depth }),
  );
  if (desk !== undefined) teachersCorner(group, [desk, z]);

  const pieces = Array.from({ length: Math.floor((depth - 1.6) / 0.8) }, (_, i) => ({
    x: left + 0.19,
    z: front + 1.4 + i * 0.8,
    wide: 0.34,
    deep: 0.8,
  }));
  const shelf = longestRun(pieces, isFree);
  const places: Place[] = [];
  if (shelf) {
    const { from, to } = shelf;
    shelves(group, [left + 0.19, (from + to) / 2], to - from, Math.PI / 2);
    places.push([left + 0.22, 0.81, from + 0.3, 0, 1], [left + 0.22, 0.81, to - 0.3, 2, 0.8]);
  }
  const corners: Place[] = [
    [-left - 0.4, 0.02, front + 0.4, 1, 1.9],
    [left + 0.4, 0.02, -front - 0.35, 4, 1.4],
    [-left - 0.4, 0.02, -front - 0.4, 2, 1.6],
  ];
  places.push(...corners.filter(([x, , at]) => isFree({ x, z: at, wide: 0.6, deep: 0.6 })));
  if (places.length > 0) plants(group, places);
}

export function buildRoom(plan: Plan) {
  const group = new THREE.Group();
  const size = sizeOf(plan.room);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(size.width, size.depth),
    surface("floor", 2.4, { color: 0xffe9d2, roughness: 0.42 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.01;
  floor.receiveShadow = true;
  group.add(floor);

  walls(group, size);
  board(group, size);
  onTheWalls(group, size);
  furniture(group, plan);
  decoration(group, plan);

  // Warm light over the tables, so the room is the brightest place on the way down.
  const glow = new THREE.PointLight(0xffe2b4, 15, 26, 1.6);
  glow.position.set(0, 4.6, 0.4);
  group.add(glow);
  return group;
}

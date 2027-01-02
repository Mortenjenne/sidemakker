// The classroom the jumpers land in, at the top of the tall building, with the roof open.
import * as THREE from "three";
import { surface } from "../look/surface";
import { ROOM, SEAT_HEIGHT, TABLES, seatOf } from "../movement/seats";
import { board } from "./board";
import { chairs } from "./chairs";
import { onTheWalls } from "./drawings";
import { plants, shelves } from "./shelves-and-plants";
import { tables } from "./tables";
import { teachersCorner } from "./teachers-corner";
import { walls } from "./walls";

export function buildRoom() {
  const group = new THREE.Group();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(ROOM, ROOM),
    surface("floor", 2.4, { color: 0xffe9d2, roughness: 0.42 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.01;
  floor.receiveShadow = true;
  group.add(floor);

  walls(group);
  board(group);
  onTheWalls(group);
  teachersCorner(group);
  shelves(group, [-ROOM / 2 + 0.19, 1], 5.2, Math.PI / 2);
  plants(group, [
    [-3.78, 0.81, -1.2, 0, 1],
    [-3.78, 0.81, 2.9, 2, 0.8],
    [3.6, 0.02, -3.6, 1, 1.9],
    [-3.6, 0.02, 3.65, 4, 1.4],
  ]);
  tables(
    group,
    TABLES.map(({ x, z }) => [x, 0, z]),
  );
  const seats = TABLES.flatMap((_, i) => [seatOf(i * 2), seatOf(i * 2 + 1)]);
  chairs(
    group,
    seats.map(({ x, z }) => [x, 0, z + 0.03]),
    SEAT_HEIGHT,
  );

  // Warm light over the tables, so the room is the brightest place on the way down.
  const glow = new THREE.PointLight(0xffe2b4, 15, 26, 1.6);
  glow.position.set(0, 4.6, 0.4);
  group.add(glow);
  return group;
}

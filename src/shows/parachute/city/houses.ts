import * as THREE from "three";
import { GROUND } from "../look/light";
import { random } from "../look/random";
import { many, type At, type Place } from "../look/shapes";
import { surface } from "../look/surface";
import { houseWall } from "../look/windows";
import type { Detail } from "../detail";
import { points, sidesOf, type AreaMap, type Point } from "./map";
import { Pile } from "./pile";

/** How high a floor is. */
const FLOOR = 3.25;

const PAINTS = [
  0xb98a4e, 0xa8674a, 0xc9b48c, 0x9c5a46, 0xb7a79a, 0xc79a62, 0x94503c, 0xd6c7ab, 0xa55f48,
  0xc2a27a,
].map((paint) => new THREE.Color(paint));
const STONE = new THREE.Color(0xd9cfbb);
const SLATE = new THREE.Color(0.34, 0.62, 0.95);
const TILE = new THREE.Color(1.25, 1.05, 0.95);
const FELT = new THREE.Color(0.3, 0.52, 0.78);

/** The same outline, moved `far` metres into the house. */
const inwards = (ring: readonly Point[], far: number) =>
  ring.map(([x, z], i): Point => {
    const [px, pz] = ring.at(i - 1)!;
    const [nx, nz] = ring[(i + 1) % ring.length]!;
    const before = Math.hypot(x - px, z - pz);
    const after = Math.hypot(nx - x, nz - z);
    const a = [(pz - z) / before, (x - px) / before] as const;
    const b = [(z - nz) / after, (nx - x) / after] as const;
    const k = far / (1 + a[0] * b[0] + a[1] * b[1]);
    return [x + (a[0] + b[0]) * k, z + (a[1] + b[1]) * k];
  });

/** What the map knows of a house, and what chance adds: its colours and where its windows begin. */
function designed([far, floors, inset, ...flat]: AreaMap["houses"][number], next: () => number) {
  const paint = PAINTS[Math.floor(next() * PAINTS.length)]!.clone();
  paint.multiplyScalar(0.85 + next() * 0.3);
  const ground = floors > 3 && next() < 0.65 ? STONE : paint;
  const roof = inset === 0 ? FELT : (next() < 0.55 ? SLATE : TILE).clone();
  if (inset > 0) roof.multiplyScalar(0.8 + next() * 0.4);
  const deep = inset / 10;
  return {
    far,
    floors,
    /** How far the roof leans in. It is 0 on a flat one. */
    deep,
    rings: flat.map(points),
    paint,
    ground,
    roof,
    start: Math.floor(next() * 8),
    top: GROUND + floors * FLOOR + (floors > 2 ? 0.9 : 0.1),
    /** How high the steep part of the roof is. */
    rise: Math.min(2.9, deep * 0.3 * 3.4),
  };
}
type House = ReturnType<typeof designed>;
type Side = ReturnType<typeof sidesOf>[number];

const lengthOf = ({ from, to }: Side) => Math.hypot(to[0] - from[0], to[1] - from[1]);

function wallOf(house: House, side: Side, walls: Pile) {
  const { floors, top, paint, ground, start, far } = house;
  const {
    from: [x, z],
    to: [nx, nz],
    i,
  } = side;
  const long = lengthOf(side);
  // The two houses 34 metres away are drawn without windows, as they were in the tryout.
  const bays = long > 1.9 && far !== 34 ? Math.max(1, Math.round(long / 2.7)) : 0;
  const wall = (low: number, high: number, colour: THREE.Color, from: number, to: number) =>
    walls.quad([x, low, z], [x, high, z], [nx, high, nz], [nx, low, nz], colour, [
      bays && (start + i) / 8,
      bays && from / 8,
      bays && (start + i + bays) / 8,
      bays && to / 8,
    ]);
  const first = GROUND + FLOOR + 0.35;
  const last = floors > 1 ? top - 0.5 : first;
  wall(GROUND, first, ground, start, start + 1);
  if (floors > 1) wall(first, last, paint, start + 1, start + floors);
  const edge = floors > 3 ? STONE : paint;
  walls.quad([x, last, z], [x, top, z], [nx, top, nz], [nx, last, nz], edge);
}

/** Small windows along the steep part of a roof, and a chimney over every third of them. */
function onTheRoof(house: House, side: Side, dormers: Place[], chimneys: Place[]) {
  const { top, rise, deep } = house;
  const {
    from: [x, z],
    to: [nx, nz],
  } = side;
  const long = lengthOf(side);
  const turn = Math.atan2(nz - z, x - nx);
  const count = Math.floor(long / 5.4);
  // The way into the house, a right angle from the wall.
  const [ix, iz] = [-(nz - z) / long, (nx - x) / long];
  for (let n = 0; n < count; n++) {
    const s = (n + 0.5) / count;
    const [mx, mz] = [x + (nx - x) * s, z + (nz - z) * s];
    dormers.push([mx + ix * 0.85, top + 1.35, mz + iz * 0.85, turn]);
    if (n % 3 === 1) chimneys.push([mx + ix * deep, top + rise + 1.3, mz + iz * deep, turn]);
  }
}

/** One ring of a steep roof, which is less steep at the top. */
function roofOf({ top, rise, deep, roof }: House, ring: readonly Point[], roofs: Pile) {
  const eaves = inwards(ring, deep * 0.3);
  const ridge = inwards(ring, deep);
  const at = ([x, z]: Point, y: number): At => [x, top + y, z];
  for (const { from, to, i } of sidesOf(ring)) {
    const j = (i + 1) % ring.length;
    const [a, b, c, d] = [eaves[i]!, eaves[j]!, ridge[i]!, ridge[j]!];
    roofs.quad(at(from, 0), at(a, rise), at(b, rise), at(to, 0), roof);
    roofs.quad(at(a, rise), at(c, rise + 0.9), at(d, rise + 0.9), at(b, rise), roof);
  }
}

function built(house: House, detail: Detail, [walls, roofs]: [Pile, Pile]) {
  const { rings, deep, top, rise, roof, far } = house;
  const [dormers, chimneys]: [Place[], Place[]] = [[], []];
  for (const ring of rings) {
    for (const side of sidesOf(ring)) {
      wallOf(house, side, walls);
      const hasWindows = deep > 0 && lengthOf(side) >= 6 && rise >= 2 && far <= detail.dormers;
      if (hasWindows) onTheRoof(house, side, dormers, chimneys);
    }
    if (deep > 0) roofOf(house, ring, roofs);
  }
  const ridge = rings.map((ring) => inwards(ring, deep));
  roofs.flat(ridge, top + (deep > 0 ? rise + 0.9 : 0), roof);
  return { dormers, chimneys };
}

/** Blocks of flats with steep roofs of slate or tiles, small windows in them, and chimneys. */
export function houses(map: AreaMap, detail: Detail) {
  const next = random(42);
  const [walls, roofs] = [new Pile(), new Pile()];
  const all = map.houses
    .filter(([far, floors, inset]) => {
      // The flats next door are built with more care together with the school.
      const isNeighbour = far === 23 && floors === 5 && inset === 22;
      return far <= detail.reach && !isNeighbour;
    })
    .map((house) => built(designed(house, next), detail, [walls, roofs]));
  const dormers = all.flatMap((one) => one.dormers);
  const chimneys = all.flatMap((one) => one.chimneys);
  const group = new THREE.Group();
  const wall = houseWall(2.2, { vertexColors: true });
  const roof = surface("tiles", 4, { bumps: "tiles-bumps", vertexColors: true });
  const [front, above] = [walls.mesh(wall), roofs.mesh(roof)];
  group.add(front, above);
  const frame = new THREE.MeshStandardMaterial({ color: 0x62666c, roughness: 0.85 });
  const pane = new THREE.MeshStandardMaterial({
    color: 0x1d2530,
    emissive: 0xffb765,
    emissiveIntensity: 0.55,
  });
  many(group, new THREE.BoxGeometry(1.35, 1.7, 1.5), frame, dormers).castShadow = false;
  many(group, new THREE.BoxGeometry(0.95, 1.15, 1.56), pane, dormers).castShadow = false;
  const brick = surface("brick-pale", 1.6, { color: 0xb98a7a });
  many(group, new THREE.BoxGeometry(1.5, 2.2, 0.8), brick, chimneys).castShadow = false;
  return group;
}

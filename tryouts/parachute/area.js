// The real streets, lakes, trees and houses around the school, from OpenStreetMap. The map says where
// everything is and often how many floors a house has. The colours, windows and roofs are our own.
import * as THREE from "three";
import { joined, many } from "./furniture.js";
import { GROUND, houseWall, random, surface } from "./look.js";
import { planted, streetLamps, water } from "./nature.js";
import { buildRows } from "./rows.js";

const FLOOR = 3.25;
let area = null;

export async function loadArea() {
  area = await (await fetch("assets/area.json")).json();
}

/** The map is in tenths of a metre, one number after the other. */
const points = (flat) =>
  Array.from({ length: flat.length / 2 }, (_, i) => [flat[i * 2] / 10, flat[i * 2 + 1] / 10]);

/** Triangles that share one material, each with its own colour. */
class Pile {
  position = [];
  uv = [];
  colour = [];

  triangle(a, b, c, colour, uvs = [0, 0, 0, 0, 0, 0]) {
    this.position.push(...a, ...b, ...c);
    this.uv.push(...uvs);
    for (let i = 0; i < 3; i++) this.colour.push(colour.r, colour.g, colour.b);
  }

  /** Low left, high left, high right, low right. */
  quad(a, b, c, d, colour, [u0, v0, u1, v1] = [0, 0, 0, 0]) {
    this.triangle(a, b, c, colour, [u0, v0, u0, v1, u1, v1]);
    this.triangle(a, c, d, colour, [u0, v0, u1, v1, u1, v0]);
  }

  /** A flat piece with holes, seen from above. */
  flat(rings, y, colour) {
    const shapes = rings.map((ring) => ring.map(([x, z]) => new THREE.Vector2(x, z)));
    const all = rings.flat();
    for (const face of THREE.ShapeUtils.triangulateShape(shapes[0], shapes.slice(1))) {
      const [a, b, c] = face.map((i) => all[i]);
      const isDown = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0;
      const corners = (isDown ? [a, c, b] : [a, b, c]).map(([x, z]) => [x, y, z]);
      this.triangle(...corners, colour);
    }
  }

  mesh(material) {
    const shape = new THREE.BufferGeometry();
    shape.setAttribute("position", new THREE.Float32BufferAttribute(this.position, 3));
    shape.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    shape.setAttribute("color", new THREE.Float32BufferAttribute(this.colour, 3));
    shape.computeVertexNormals();
    const mesh = new THREE.Mesh(shape, material);
    mesh.receiveShadow = true;
    return mesh;
  }
}

/** The same outline, moved `far` metres into the house. */
function inwards(ring, far) {
  return ring.map(([x, z], i) => {
    const [px, pz] = ring.at(i - 1);
    const [nx, nz] = ring[(i + 1) % ring.length];
    const before = Math.hypot(x - px, z - pz);
    const after = Math.hypot(nx - x, nz - z);
    const a = [(pz - z) / before, (x - px) / before];
    const b = [(z - nz) / after, (nx - x) / after];
    const k = far / (1 + a[0] * b[0] + a[1] * b[1]);
    return [x + (a[0] + b[0]) * k, z + (a[1] + b[1]) * k];
  });
}

const PAINTS = [
  0xb98a4e, 0xa8674a, 0xc9b48c, 0x9c5a46, 0xb7a79a, 0xc79a62, 0x94503c, 0xd6c7ab, 0xa55f48,
  0xc2a27a,
].map((paint) => new THREE.Color(paint));
const STONE = new THREE.Color(0xd9cfbb);
const SLATE = new THREE.Color(0.34, 0.62, 0.95);
const TILE = new THREE.Color(1.25, 1.05, 0.95);
const FELT = new THREE.Color(0.3, 0.52, 0.78);

/** Blocks of flats with steep roofs of slate or tiles, small windows in them, and chimneys. */
function houses(detail) {
  const next = random(42);
  const walls = new Pile();
  const roofs = new Pile();
  const dormers = [];
  const chimneys = [];
  for (const [far, floors, inset, ...flat] of area.houses) {
    // The flats next door are built with more care together with the school.
    const isNeighbour = far === 23 && floors === 5 && inset === 22;
    if (far > detail.reach || isNeighbour) continue;
    const rings = flat.map(points);
    const paint = PAINTS[Math.floor(next() * PAINTS.length)].clone();
    paint.multiplyScalar(0.85 + next() * 0.3);
    const ground = floors > 3 && next() < 0.65 ? STONE : paint;
    const roof = inset === 0 ? FELT : (next() < 0.55 ? SLATE : TILE).clone();
    if (inset > 0) roof.multiplyScalar(0.8 + next() * 0.4);
    const top = GROUND + floors * FLOOR + (floors > 2 ? 0.9 : 0.1);
    const start = Math.floor(next() * 8);
    const steep = (inset / 10) * 0.3;
    const eaves = rings.map((ring) => inwards(ring, steep));
    const ridge = rings.map((ring) => inwards(ring, inset / 10));
    const rise = Math.min(2.9, steep * 3.4);
    rings.forEach((ring, r) => {
      ring.forEach(([x, z], i) => {
        const j = (i + 1) % ring.length;
        const [nx, nz] = ring[j];
        const long = Math.hypot(nx - x, nz - z);
        const bays = long > 1.9 && far !== 34 ? Math.max(1, Math.round(long / 2.7)) : 0;
        const wall = (low, high, colour, from, to) =>
          walls.quad([x, low, z], [x, high, z], [nx, high, nz], [nx, low, nz], colour, [
            bays && (start + i) / 8,
            bays && from / 8,
            bays && (start + i + bays) / 8,
            bays && to / 8,
          ]);
        const first = GROUND + FLOOR + 0.35;
        wall(GROUND, first, ground, start, start + 1);
        if (floors > 1) wall(first, top - 0.5, paint, start + 1, start + floors);
        walls.quad(
          [x, floors > 1 ? top - 0.5 : first, z],
          [x, top, z],
          [nx, top, nz],
          [nx, floors > 1 ? top - 0.5 : first, nz],
          floors > 3 ? STONE : paint,
        );
        if (inset === 0) return;
        const [a, b] = [eaves[r][i], eaves[r][j]];
        const [c, d] = [ridge[r][i], ridge[r][j]];
        const at = ([px, pz], y) => [px, top + y, pz];
        roofs.quad([x, top, z], at(a, rise), at(b, rise), [nx, top, nz], roof);
        roofs.quad(at(a, rise), at(c, rise + 0.9), at(d, rise + 0.9), at(b, rise), roof);
        if (long < 6 || rise < 2 || far > detail.dormers) return;
        const turn = Math.atan2(nz - z, x - nx);
        const count = Math.floor(long / 5.4);
        for (let n = 0; n < count; n++) {
          const s = (n + 0.5) / count;
          const [mx, mz] = [x + (nx - x) * s, z + (nz - z) * s];
          // The way into the house, a right angle from the wall.
          const [ix, iz] = [-(nz - z) / long, (nx - x) / long];
          dormers.push([mx + ix * 0.85, top + 1.35, mz + iz * 0.85, turn]);
          if (n % 3 === 1)
            chimneys.push([mx + ix * (inset / 10), top + rise + 1.3, mz + iz * (inset / 10), turn]);
        }
      });
    });
    roofs.flat(ridge, top + (inset ? rise + 0.9 : 0), roof);
  }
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

/** A road as a ribbon of a given width along its middle line. */
function ribbon(pile, line, wide, y, colour) {
  const edges = line.map(([x, z], i) => {
    const [ax, az] = line[Math.max(0, i - 1)];
    const [bx, bz] = line[Math.min(line.length - 1, i + 1)];
    const long = Math.hypot(bx - ax, bz - az) || 1;
    const [sx, sz] = [((bz - az) / long) * (wide / 2), ((ax - bx) / long) * (wide / 2)];
    return [
      [x + sx, y, z + sz],
      [x - sx, y, z - sz],
    ];
  });
  for (let i = 1; i < edges.length; i++)
    pile.quad(edges[i - 1][1], edges[i][1], edges[i][0], edges[i - 1][0], colour);
}

/** Every `step` metres along a line: where it is, and which way the line goes there. */
function along(line, step, start = step / 2) {
  const places = [];
  let left = start;
  for (let i = 1; i < line.length; i++) {
    const [[ax, az], [bx, bz]] = [line[i - 1], line[i]];
    const long = Math.hypot(bx - ax, bz - az);
    const [dx, dz] = [(bx - ax) / long, (bz - az) / long];
    for (; left < long; left += step) places.push({ x: ax + dx * left, z: az + dz * left, dx, dz });
    left -= long;
  }
  return places;
}

const layer = (n) => ({
  polygonOffset: true,
  polygonOffsetFactor: -n,
  polygonOffsetUnits: -n * 2,
  vertexColors: true,
});

/** The street in front of the school is drawn by hand, with nothing parked in the way. */
const atSchool = (x, z) => Math.abs(x) < 34 && z > -60 && z < 36;

function streets(detail) {
  const next = random(12);
  const pavements = new Pile();
  const roads = new Pile();
  const grey = new THREE.Color(0.8, 0.78, 0.76);
  const dark = new THREE.Color(0.8, 0.8, 0.84);
  const gravel = new THREE.Color(1.1, 0.95, 0.76);
  const marks = [];
  const lamps = [];
  const cars = [];
  for (const [w, ...flat] of area.roads) {
    const wide = w / 10;
    const line = points(flat);
    if (wide < 3) {
      ribbon(pavements, line, wide, GROUND + 0.09, gravel);
      continue;
    }
    ribbon(pavements, line, wide + 5, GROUND + 0.08, grey);
    ribbon(roads, line, wide, GROUND + 0.12, dark);
    if (Math.hypot(...line[0]) > detail.dormers + 150) continue;
    if (wide > 7)
      for (const { x, z, dx, dz } of along(line, 9))
        marks.push([x, GROUND + 0.16, z, Math.atan2(dx, dz)]);
    if (wide < 6) continue;
    along(line, 27).forEach(({ x, z, dx, dz }, i) => {
      const side = (i % 2 ? 1 : -1) * (wide / 2 + 0.7);
      const [lx, lz] = [x + dz * side, z - dx * side];
      if (!atSchool(lx, lz)) lamps.push([lx, lz]);
    });
    for (const side of [-1, 1])
      for (const { x, z, dx, dz } of along(line, 5.6, 9)) {
        const [cx, cz] = [x + dz * side * (wide / 2 - 0.95), z - dx * side * (wide / 2 - 0.95)];
        if (next() < 0.55 && !atSchool(cx, cz))
          cars.push([cx, GROUND + 0.14, cz, Math.atan2(dx, dz) + (side > 0 ? 0 : Math.PI)]);
      }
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

/** Something seen from the side, `wide` metres thick, with its front towards +z. */
function sideways(outline, wide) {
  const shape = new THREE.Shape(outline.map(([z, y]) => new THREE.Vector2(-z, y)));
  return new THREE.ExtrudeGeometry(shape, { depth: wide, bevelEnabled: false, curveSegments: 4 })
    .rotateY(Math.PI / 2)
    .translate(-wide / 2, 0, 0);
}

const lamp = (x, z) => new THREE.BoxGeometry(0.3, 0.13, 0.04).translate(x, 0.68, z);

/** Small cars: a painted body and roof, dark windows, wheels, and lamps in front and behind. */
function parked(group, cars) {
  const paint = new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.3 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x11151a, roughness: 0.2, metalness: 0.2 });
  const colours = [0xb9bcc0, 0x24282d, 0x7d2a26, 0x2f4a6b, 0xe4e2dc, 0x4b5157, 0x8a8f94, 0x2f5a4a];
  const body = sideways(
    [
      [-1.95, 0.32],
      [2, 0.32],
      [2.05, 0.62],
      [1.85, 0.8],
      [0.85, 0.94],
      [-1.75, 0.98],
      [-2, 0.72],
    ],
    1.72,
  );
  const roof = sideways(
    [
      [-1.05, 1.42],
      [0.1, 1.42],
      [0.02, 1.48],
      [-1, 1.48],
    ],
    1.4,
  );
  const glass = sideways(
    [
      [-1.72, 0.96],
      [0.86, 0.92],
      [0.1, 1.42],
      [-1.05, 1.42],
    ],
    1.5,
  );
  const wheels = [-1.22, 1.24].flatMap((z) =>
    [-0.78, 0.78].map((x) =>
      new THREE.CylinderGeometry(0.31, 0.31, 0.2, 10).rotateZ(Math.PI / 2).translate(x, 0.31, z),
    ),
  );
  many(group, joined([body, roof]), paint, cars, colours);
  many(group, joined([glass, ...wheels]), dark, cars).castShadow = false;
  const red = new THREE.MeshStandardMaterial({ color: 0x8f1712, roughness: 0.4 });
  const clear = new THREE.MeshStandardMaterial({ color: 0xe9ecef, roughness: 0.2 });
  many(group, joined([lamp(-0.62, -2), lamp(0.62, -2)]), red, cars).castShadow = false;
  many(group, joined([lamp(-0.62, 2.03), lamp(0.62, 2.03)]), clear, cars).castShadow = false;
}

/** Is a place inside this outline? */
function isInside(ring, x, z) {
  let inside = false;
  ring.forEach(([ax, az], i) => {
    const [bx, bz] = ring.at(i - 1);
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
  });
  return inside;
}

/** Parks, churchyards and strips of grass, with more trees than the map knows of. */
function greens(detail) {
  const next = random(8);
  const grass = new Pile();
  const spots = [];
  for (const flat of area.green) {
    const rings = flat.map(points);
    const light = 0.8 + next() * 0.35;
    grass.flat(rings, GROUND + 0.05, new THREE.Color(0.8 * light, 0.95 * light, 0.5 * light));
    const xs = rings[0].map(([x]) => x);
    const zs = rings[0].map(([, z]) => z);
    const [left, top] = [Math.min(...xs), Math.min(...zs)];
    const [wide, deep] = [Math.max(...xs) - left, Math.max(...zs) - top];
    for (let n = 0; n < (wide * deep) / 260; n++) {
      const [x, z] = [left + next() * wide, top + next() * deep];
      const isIn = isInside(rings[0], x, z) && !rings.slice(1).some((ring) => isInside(ring, x, z));
      if (isIn && Math.hypot(x, z) < detail.reach) spots.push([x, z, 2.2 + next() * 1.6]);
    }
  }
  const lawn = surface("asphalt", 7, { color: 0x86a04c, ...layer(1) });
  return [grass.mesh(lawn), spots];
}

// The view from the lake to the school is kept open.
const isInTheWay = ([x, z]) => x > -16 && x < 26 && z > -62 && z < -28;

function trees(detail, more) {
  const mapped = points(area.trees).filter((spot) => !isInTheWay(spot));
  const near = mapped.filter(([x, z]) => Math.hypot(x, z) < 190).map(([x, z]) => [x, z, 3.3]);
  const far = mapped.filter(([x, z]) => {
    const away = Math.hypot(x, z);
    return away >= 190 && away < detail.reach;
  });
  const others = [...far.map(([x, z]) => [x, z, 3.2]), ...more];
  // With fewer trees, those that are left are spread over the whole area.
  const every = Math.max(1, others.length / detail.trees);
  const kept = others.filter((_, i) => Math.floor(i / every) !== Math.floor((i - 1) / every));
  return new THREE.Group().add(planted(near, true), planted(kept));
}

export function buildArea(detail) {
  const time = { value: 0 };
  const group = new THREE.Group();
  const [lawns, spots] = greens(detail);
  const lake = new Pile();
  const bank = new Pile();
  const white = new THREE.Color(1, 1, 1);
  for (const flat of area.water) {
    const rings = flat.map(points);
    lake.flat(rings, GROUND + 0.14, white);
    // Islands and banks end in a low stone edge.
    for (const ring of rings)
      ribbon(bank, [...ring, ring[0]], 1.3, GROUND + 0.24, new THREE.Color(0.9, 0.86, 0.8));
  }
  group.add(
    lawns,
    lake.mesh(water(time)),
    bank.mesh(surface("pavement", 2, layer(8))),
    houses(detail),
    streets(detail),
    trees(detail, spots),
    buildRows(area.rows, detail),
  );
  return { group, time };
}

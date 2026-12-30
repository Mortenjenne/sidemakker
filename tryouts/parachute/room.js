// The classroom the jumpers land in: 8 x 8 metres without a roof, on top of the low wing.
import * as THREE from "three";
import { chairs, joined, many, oak, plants, shelves, steel, tables, tube } from "./furniture.js";
import { surface } from "./look.js";

export const ROOM = 8;
const HALF = ROOM / 2;
const WALL = 2.6;
/** The two walls towards the camera are cut low, so that you can look in. */
const LOW = 0.9;
const TABLE = { width: 1.2, depth: 0.6, height: 0.72 };
/** How far behind the middle of the table you sit. */
const CHAIR = 0.52;
export const SEAT_HEIGHT = 0.47;

const COLUMNS = [-2.65, 0, 2.65];
const ROWS = [-2.7, -0.95, 0.8, 2.55];

/** The middle of each table. The board is at -z, and the first tables are closest to it. */
export const TABLES = ROWS.flatMap((z) => COLUMNS.map((x) => ({ x, z })));

/** Where student `i` sits: two at each table. */
export function seatOf(i) {
  const { x, z } = TABLES[Math.floor(i / 2) % TABLES.length];
  return new THREE.Vector3(x + (i % 2 ? 0.3 : -0.3), 0, z + CHAIR);
}

function drawn(width, height, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext("2d"));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: texture, roughness: 0.85 });
}

function box(parent, material, [w, h, d], [x, y, z]) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/** White walls, painted halfway up, with brick on the outside as the rest of the school. */
function walls(group) {
  const plaster = new THREE.MeshStandardMaterial({ color: 0xe4e0d6, roughness: 0.92 });
  const paint = new THREE.MeshStandardMaterial({ color: 0x7fa6a3, roughness: 0.75 });
  const brick = surface("brick", 1.7, { bumps: "brick-bumps", color: 0xffc9b4 });
  const cap = oak(0xf6dcb6);
  for (const [high, x, z, isAcross] of [
    [WALL, 0, -HALF, true],
    [LOW, 0, HALF, true],
    [WALL, HALF, 0, false],
    [LOW, -HALF, 0, false],
  ]) {
    const out = (n) => [x + Math.sign(x) * n, z + Math.sign(z) * n];
    const wall = (material, thick, height, at, y = height / 2, longer = 0.5) =>
      box(
        group,
        material,
        isAcross ? [ROOM + longer, height, thick] : [thick, height, ROOM + longer],
        [out(at)[0], y, out(at)[1]],
      );
    wall(plaster, 0.12, high, 0.06, high / 2, 0.12);
    wall(brick, 0.13, high, 0.185);
    wall(cap, 0.29, 0.035, 0.12, high + 0.0175, 0.54);
    wall(paint, 0.012, Math.min(1.05, high - 0.02), -0.005, Math.min(1.05, high - 0.02) / 2, 0);
    wall(cap, 0.03, 0.09, -0.015, 0.055, 0);
  }
}

/** A green board with chalk on it, a wooden frame, a tray, and a clock above. */
function board(group) {
  const chalk = drawn(1536, 512, (draw) => {
    draw.fillStyle = "#23473c";
    draw.fillRect(0, 0, 1536, 512);
    // Old chalk that was never quite wiped off.
    for (let i = 0; i < 60; i++) {
      draw.fillStyle = `rgb(255 255 255 / ${0.006 + (i % 5) * 0.003})`;
      draw.beginPath();
      draw.ellipse((i * 271) % 1536, (i * 97) % 512, 190, 34, (i % 7) * 0.2 - 0.6, 0, 7);
      draw.fill();
    }
    draw.strokeStyle = "rgb(255 255 255 / 88%)";
    draw.fillStyle = "rgb(255 255 255 / 90%)";
    draw.lineWidth = 5;
    draw.lineCap = "round";
    draw.font = "600 118px 'Segoe Print', 'Bradley Hand', 'Comic Sans MS', cursive";
    draw.fillText("Nye pladser!", 90, 200);
    draw.font = "400 54px 'Segoe Print', 'Bradley Hand', 'Comic Sans MS', cursive";
    draw.fillText("Hvem er din sidemakker?", 96, 310);
    draw.strokeStyle = "rgb(255 214 74 / 85%)";
    draw.beginPath();
    draw.moveTo(94, 232);
    draw.quadraticCurveTo(460, 256, 800, 226);
    draw.stroke();
    // A parachute, as a child would draw it.
    draw.strokeStyle = "rgb(255 255 255 / 88%)";
    draw.beginPath();
    draw.arc(1230, 205, 150, Math.PI, 0);
    for (let i = 0; i < 4; i++) draw.arc(1342.5 - i * 75, 205, 37.5, 0, Math.PI, true);
    for (const x of [1080, 1155, 1230, 1305, 1380]) {
      draw.moveTo(x, 205);
      draw.lineTo(1230, 380);
    }
    draw.moveTo(1252, 402);
    draw.arc(1230, 402, 22, 0, 7);
    draw.moveTo(1230, 424);
    draw.lineTo(1230, 470);
    draw.moveTo(1195, 420);
    draw.lineTo(1230, 440);
    draw.lineTo(1265, 420);
    draw.stroke();
  });
  const frame = oak(0xe9c79a);
  const z = -HALF + 0.03;
  box(group, chalk, [3.6, 1.2, 0.03], [0, 1.62, z]);
  for (const y of [1, 2.24]) box(group, frame, [3.72, 0.05, 0.05], [0, y, z]);
  for (const x of [-1.84, 1.84]) box(group, frame, [0.05, 1.29, 0.05], [x, 1.62, z]);
  box(group, frame, [3.6, 0.02, 0.1], [0, 0.98, z + 0.05]);
  const sticks = new THREE.CylinderGeometry(0.007, 0.007, 0.07, 6).rotateZ(Math.PI / 2);
  const places = [-1.2, -1.05, -0.4, 0.6, 1.3].map((x) => [x, 1, z + 0.06]);
  many(
    group,
    sticks,
    new THREE.MeshStandardMaterial({ roughness: 0.9 }),
    places,
    [0xffffff, 0xffe27a, 0xff9d9d],
  );

  const clock = drawn(256, 256, (draw) => {
    draw.fillStyle = "#f4f2ec";
    draw.fillRect(0, 0, 256, 256);
    draw.translate(128, 128);
    draw.fillStyle = "#17191d";
    for (let i = 0; i < 12; i++) {
      draw.fillRect(-4, -112, 8, i % 3 ? 16 : 28);
      draw.rotate(Math.PI / 6);
    }
    draw.rotate(4.3);
    draw.fillRect(-6, -62, 12, 74);
    draw.rotate(2.6);
    draw.fillRect(-4, -96, 8, 110);
  });
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.17, 32), clock);
  face.position.set(-2.9, 2.1, z + 0.03);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.016, 8, 36), steel());
  rim.position.copy(face.position);
  group.add(face, rim);
}

const CRAYONS = ["#e2473b", "#2f7fc4", "#f2b632", "#3f9b57", "#8a55b0", "#ef7fae", "#f07f2e"];

/** Drawings by children who don't exist. Each has its own subject. */
function drawing(kind) {
  return drawn(200, 260, (draw) => {
    const colour = (n) => CRAYONS[(kind * 3 + n) % CRAYONS.length];
    draw.fillStyle = "#f7f4ec";
    draw.fillRect(0, 0, 200, 260);
    draw.lineWidth = 7;
    draw.lineCap = "round";
    draw.lineJoin = "round";
    const line = (stroke, points) => {
      draw.strokeStyle = stroke;
      draw.beginPath();
      for (const [x, y] of points) draw.lineTo(x, y);
      draw.stroke();
    };
    line("#3f9b57", [
      [14, 226],
      [60, 218],
      [120, 228],
      [186, 219],
    ]);
    if (kind % 4 === 0) {
      line(colour(0), [
        [50, 220],
        [50, 140],
        [100, 92],
        [150, 140],
        [150, 220],
      ]);
      line(colour(1), [
        [88, 220],
        [88, 174],
        [114, 174],
        [114, 220],
      ]);
    } else if (kind % 4 === 1) {
      for (let i = 0; i < 5; i++) {
        draw.strokeStyle = CRAYONS[i];
        draw.beginPath();
        draw.arc(100, 190, 84 - i * 11, Math.PI, 0);
        draw.stroke();
      }
    } else if (kind % 4 === 2) {
      draw.fillStyle = colour(0);
      draw.beginPath();
      draw.arc(100, 105, 60, Math.PI, 0);
      draw.fill();
      line("#2b2d33", [
        [42, 106],
        [100, 176],
        [158, 106],
      ]);
      line(colour(2), [
        [100, 176],
        [100, 206],
      ]);
    } else {
      for (const x of [58, 104, 150]) {
        line("#3f9b57", [
          [x, 220],
          [x, 150],
        ]);
        draw.fillStyle = colour(x);
        for (let i = 0; i < 6; i++) {
          draw.beginPath();
          draw.arc(x + Math.cos(i) * 16, 138 + Math.sin(i) * 16, 10, 0, 7);
          draw.fill();
        }
      }
    }
    draw.fillStyle = "#f2b632";
    draw.beginPath();
    draw.arc(162, 40, 20, 0, 7);
    draw.fill();
  });
}

/** The string hangs a little between its nails. */
const hang = (n) => 2.5 - Math.sin((n % 1) * Math.PI) * 0.13;

function onTheWalls(group) {
  const x = HALF - 0.022;
  for (let i = 0; i < 16; i++) {
    const at = [x, 2.02 - Math.floor(i / 8) * 0.5 + ((i * 7) % 3) * 0.015, -2.9 + (i % 8) * 0.78];
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.33, 0.43), drawing(i));
    paper.position.set(...at);
    paper.rotation.set(0, -Math.PI / 2, 0);
    paper.rotateZ((((i * 5) % 7) - 3) * 0.012);
    group.add(paper);
  }
  // Paper flags on a string, from corner to corner above the board and along the drawings.
  const flag = new THREE.Shape([
    new THREE.Vector2(-0.07, 0),
    new THREE.Vector2(0.07, 0),
    new THREE.Vector2(0, -0.17),
  ]);
  const cloth = new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.DoubleSide });
  const back = Array.from({ length: 33 }, (_, i) => [-3.85 + i * 0.24, hang(i / 11), -HALF + 0.03]);
  const side = Array.from({ length: 33 }, (_, i) => [
    x,
    hang(i / 11),
    -3.85 + i * 0.24,
    Math.PI / 2,
  ]);
  many(group, new THREE.ShapeGeometry(flag), cloth, [...back, ...side], CRAYONS);
}

/** The teacher's corner: a desk, a globe and a lamp. */
function teacher(group) {
  const [x, z] = [-2.9, -3.45];
  const wood = oak(0xf0cfa0);
  box(group, wood, [1.3, 0.035, 0.62], [x, 0.75, z]);
  box(group, wood, [0.4, 0.7, 0.55], [x - 0.42, 0.37, z]);
  many(
    group,
    joined([
      tube(
        [
          [0.58, 0, 0.26],
          [0.58, 0.74, 0.26],
        ],
        0.016,
        1,
      ),
      tube(
        [
          [0.58, 0, -0.26],
          [0.58, 0.74, -0.26],
        ],
        0.016,
        1,
      ),
    ]),
    steel(),
    [[x, 0, z]],
  );
  const world = drawn(256, 128, (draw) => {
    draw.fillStyle = "#3f86b5";
    draw.fillRect(0, 0, 256, 128);
    draw.fillStyle = "#6fa35a";
    for (const [px, py, w, h] of [
      [60, 40, 24, 20],
      [74, 84, 13, 24],
      [140, 36, 26, 14],
      [142, 72, 18, 26],
      [188, 42, 36, 20],
      [214, 94, 14, 9],
    ]) {
      draw.beginPath();
      draw.ellipse(px, py, w, h, 0.3, 0, 7);
      draw.fill();
    }
  });
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 16), world);
  globe.position.set(x + 0.42, 0.99, z);
  globe.rotation.z = 0.4;
  globe.castShadow = true;
  group.add(globe);
  many(
    group,
    tube(
      [
        [0.42, 0.77, 0],
        [0.42, 0.84, 0],
      ],
      0.02,
      1,
    ),
    steel(),
    [[x, 0, z]],
  );
}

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
  teacher(group);
  shelves(group, [-HALF + 0.19, 1], 5.2, Math.PI / 2);
  plants(group, [
    [-3.78, 0.81, -1.2, 0, 1],
    [-3.78, 0.81, 2.9, 2, 0.8],
    [3.6, 0.02, -3.6, 1, 1.9],
    [-3.6, 0.02, 3.65, 4, 1.4],
  ]);
  tables(
    group,
    TABLES.map(({ x, z }) => [x, 0, z]),
    TABLE,
  );
  const seats = TABLES.flatMap((_, i) => [seatOf(i * 2), seatOf(i * 2 + 1)]);
  chairs(
    group,
    seats.map(({ x, z }) => [x, 0, z + 0.03]),
    SEAT_HEIGHT,
  );

  // Warm light over the tables, so the room is the brightest place on the way down.
  const glow = new THREE.PointLight(0xffe2b4, 17, 26, 1.6);
  glow.position.set(0, 4.6, 0.4);
  group.add(glow);
  return group;
}

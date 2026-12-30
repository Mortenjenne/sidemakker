// The school beside the lake, modelled on photographs taken from the street: a tall factory-like
// brick building at the back of the yard, a long low wing with a coloured band along the top, and a
// newer house of old bricks behind a screen of rusty steel. The classroom is an open box in the low
// wing. The street and the lake are at -z. Everything is in metres.
import * as THREE from "three";
import { joined, many as furnish, tube } from "./furniture.js";
import { planted, streetLamps } from "./lakes.js";
import { GROUND, random, surface } from "./look.js";

const STEEL = new THREE.MeshStandardMaterial({ color: 0x4a2a27, roughness: 0.8 });
const FLAT_ROOF = new THREE.MeshStandardMaterial({ color: 0x53565a, roughness: 0.95 });
const RED_BRICK = surface("brick", 1.7, { bumps: "brick-bumps", color: 0xffc9b4 });
/** A window with a white frame and four panes, lit from inside. */
const LIT = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  map: picture(64, 96, (draw) => {
    draw.fillStyle = "#e9e6df";
    draw.fillRect(0, 0, 64, 96);
    draw.fillStyle = "#20262e";
    for (const [x, y, h] of [
      [6, 6, 24],
      [35, 6, 24],
      [6, 36, 54],
      [35, 36, 54],
    ])
      draw.fillRect(x, y, 23, h);
  }),
  emissiveMap: picture(64, 96, (draw) => {
    draw.fillStyle = "#000";
    draw.fillRect(0, 0, 64, 96);
    for (const [x, y, h] of [
      [6, 6, 24],
      [35, 6, 24],
      [6, 36, 54],
      [35, 36, 54],
    ]) {
      const light = draw.createLinearGradient(0, y, 0, y + h);
      light.addColorStop(0, "#ffd9a0");
      light.addColorStop(1, "#a8622c");
      draw.fillStyle = light;
      draw.fillRect(x, y, 23, h);
    }
  }),
  emissive: 0xffffff,
  emissiveIntensity: 1.5,
  roughness: 0.3,
});
const WHITE = new THREE.MeshStandardMaterial({ color: 0xe6e2da, roughness: 0.95 });

/** A picture drawn on a small canvas, to repeat over a wall. */
function picture(width, height, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext("2d"));
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Bricks from an older house, so some are red, some dark and many still have old mortar on them. */
function oldBricks() {
  const next = random(17);
  const colours = ["#a5472f", "#b8583b", "#7c3a30", "#d9c4b6", "#c98f79", "#b04e33"];
  const map = picture(128, 128, (draw) => {
    draw.fillStyle = "#b9aaa0";
    draw.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 16; y++) {
      for (let x = -1; x < 6; x++) {
        draw.fillStyle = colours[Math.floor(next() * colours.length)];
        draw.fillRect(x * 24 + (y % 2) * 12, y * 8, 23, 7);
      }
    }
  });
  map.repeat.set(11, 7);
  return new THREE.MeshStandardMaterial({ map, roughness: 0.95 });
}

/** Upright fields of white, grey, red, green and blue, as wide as they happened to be. */
function colouredBand(length) {
  const next = random(29);
  const colours = ["#e8e6e1", "#b9b7b2", "#c03a32", "#e8e6e1", "#3f8f7d", "#8a8a88", "#7a2f2b"];
  const map = picture(512, 8, (draw) => {
    for (let x = 0; x < 512;) {
      const wide = 8 + next() * 26;
      draw.fillStyle = colours[Math.floor(next() * colours.length)];
      draw.fillRect(x, 0, wide, 8);
      x += wide;
    }
  });
  map.repeat.set(length / 40, 1);
  return new THREE.MeshStandardMaterial({ map, roughness: 0.7 });
}

function block(group, material, [w, h, d], [x, y, z], roof = FLAT_ROOF) {
  const sides = [material, material, roof, material, material, material];
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), sides);
  mesh.position.set(x, GROUND + y + h / 2, z);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  group.add(mesh);
}

/** Many thin boxes of the same material, drawn in one go: windows, bars and steps. */
function many(group, material, boxes) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, boxes.length);
  const place = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  boxes.forEach(([w, h, d, x, y, z], i) => {
    const at = new THREE.Vector3(x, GROUND + y, z);
    mesh.setMatrixAt(i, place.compose(at, turn, new THREE.Vector3(w, h, d)));
  });
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
}

/** Rows of windows on the two long sides of a house. */
function windowsOn({ from, to, floors, low, high = 1.7, wide = 1.1, front, back }) {
  const count = Math.max(1, Math.round((to - from) / 2.9));
  return Array.from({ length: floors * count }, (_, i) => {
    const x = from + ((i % count) + 0.5) * ((to - from) / count);
    const y = low + Math.floor(i / count) * 3.4;
    return [front, back].map((z) => [wide, high, 0.12, x, y, z]);
  }).flat();
}

/** What makes a brick wall more than a flat side: a base, bands, sills and a crown along the roof. */
function brickwork(group, tall) {
  const pale = surface("brick-pale", 1.7, { color: 0xb98470 });
  const stone = surface("pavement", 2.4, { color: 0xd8cfc4 });
  const [middle, deep] = [(tall.from + tall.to) / 2, (tall.front + tall.back) / 2];
  const [wide, long] = [tall.to - tall.from, tall.back - tall.front];
  for (const [y, high, out, material] of [
    [0, 1.1, 0.12, stone],
    [5.2, 0.3, 0.1, pale],
    [12, 0.3, 0.1, pale],
    [17.6, 0.35, 0.16, pale],
    [18.05, 0.6, 0.3, RED_BRICK],
  ]) {
    block(group, material, [wide + out * 2, high, long + out * 2], [middle, y, deep]);
  }
  // Pillars between the windows, as on old factories.
  many(
    group,
    RED_BRICK,
    [0, 1, 2, 3, 4, 5, 6].flatMap((i) =>
      [tall.front - 0.1, tall.back + 0.1].map((z) => [
        0.55,
        16.6,
        0.24,
        tall.from + (i * wide) / 6,
        9.3,
        z,
      ]),
    ),
  );
  // The coloured stripe across the front.
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(6, 0.7, 0.1), colouredBand(16));
  stripe.position.set(tall.to - 3.3, GROUND + 9.45, tall.front - 0.09);
  group.add(stripe);
  // Upright ribs on the low wing, and a row of flat windows in its roof.
  const ribs = [];
  for (let x = -44.6; x < -20; x += 1.25) ribs.push([0.3, 5.3, 0.3, x, 2.7, -5.1]);
  for (let x = -18.6; x < -5; x += 1.25) ribs.push([0.3, 3.3, 0.3, x, 1.65, -5.1]);
  many(group, RED_BRICK, ribs);
  const roofWindows = [];
  for (let x = -42; x < -22; x += 4)
    for (const z of [-1, 5]) roofWindows.push([2.6, 0.35, 1.5, x, 6.75, z]);
  for (let x = -17; x < -7; x += 4) roofWindows.push([2.4, 0.35, 1.4, x, 5.05, 1]);
  const frames = roofWindows.map(([w, h, d, ...at]) => [w + 0.25, h - 0.08, d + 0.25, ...at]);
  many(group, STEEL, frames);
  const glass = new THREE.MeshStandardMaterial({
    color: 0x2a2018,
    emissive: 0xffc27a,
    emissiveIntensity: 1.1,
    roughness: 0.15,
  });
  many(group, glass, roofWindows);
}

const wheelAt = (x) => new THREE.TorusGeometry(0.33, 0.02, 5, 18).translate(x, 0.35, 0);

/** One bicycle, seen from the side: two wheels, a frame, a saddle and handlebars. */
function bicycle() {
  return joined([
    wheelAt(-0.52),
    wheelAt(0.52),
    tube(
      [
        [-0.52, 0.35, 0],
        [-0.12, 0.33, 0],
        [-0.24, 0.85, 0],
      ],
      0.018,
      4,
    ),
    tube(
      [
        [-0.12, 0.33, 0],
        [0.38, 0.8, 0],
        [-0.2, 0.74, 0],
      ],
      0.018,
      4,
    ),
    tube(
      [
        [0.52, 0.35, 0],
        [0.36, 1, 0],
      ],
      0.018,
      2,
    ),
    tube(
      [
        [0.3, 1.02, -0.26],
        [0.38, 1.02, 0],
        [0.3, 1.02, 0.26],
      ],
      0.014,
      6,
    ),
    new THREE.BoxGeometry(0.24, 0.05, 0.13).translate(-0.25, 0.88, 0),
  ]);
}

/** The yard and the street: bicycles, a place to play, benches, a fence of posts and lamps. */
function outside(group) {
  const next = random(61);
  const bikes = [];
  const row = (x, z, count, turn) => {
    for (let i = 0; i < count; i++)
      if (next() > 0.13) bikes.push([x + i * 0.62, GROUND + 0.22, z, turn + (next() - 0.5) * 0.3]);
  };
  row(-44, -7.6, 38, Math.PI / 2);
  row(-26, -28.6, 80, Math.PI / 2);
  row(5.5, 14, 8, 1.2);
  furnish(
    group,
    bicycle(),
    new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.4 }),
    bikes,
    [0x20242a, 0xb23a30, 0x2f6f8f, 0xd9d4c8, 0x3f7d5a, 0x20242a, 0xe0a62e, 0x6e7c8c],
  );

  // Lines for a ball game, and the goal posts.
  const lines = [];
  for (const z of [11, 19.5]) lines.push([14, 0.012, 0.09, -12, 0.215, z]);
  for (const x of [-19, -12, -5]) lines.push([0.09, 0.012, 8.5, x, 0.215, 15.25]);
  many(group, WHITE, lines);
  const goal = tube(
    [
      [0, 0, -1.4],
      [0, 2, -1.4],
      [0, 2, 1.4],
      [0, 0, 1.4],
    ],
    0.05,
    40,
  );
  furnish(group, goal, new THREE.MeshStandardMaterial({ color: 0xf0eee8, roughness: 0.5 }), [
    [-19, GROUND + 0.2, 15.25],
    [-5, GROUND + 0.2, 15.25],
  ]);

  // Table tennis, as in the photograph from inside, and benches around the trees.
  const top = new THREE.MeshStandardMaterial({ color: 0x2f6fa8, roughness: 0.6 });
  block(group, top, [2.74, 0.06, 1.52], [24, 0.93, 16], top);
  block(group, WHITE, [0.02, 0.15, 1.7], [24, 0.99, 16], WHITE);
  many(group, STEEL, [
    [0.1, 0.75, 1.2, 23, 0.57, 16],
    [0.1, 0.75, 1.2, 25, 0.57, 16],
  ]);
  const seats = [];
  for (const [x, z] of [
    [30, 13],
    [30, 20],
    [36, 16.5],
    [-26, 14],
    [-26, 19],
  ])
    seats.push(
      [2.2, 0.07, 0.42, x, 0.68, z],
      [0.08, 0.46, 0.36, x - 0.9, 0.43, z],
      [0.08, 0.46, 0.36, x + 0.9, 0.43, z],
    );
  many(group, surface("oak", 1.2), seats);

  // A climbing frame: a net of ropes around a mast.
  const ropes = [];
  for (let i = 0; i < 8; i++) {
    const [c, s] = [Math.cos((i * Math.PI) / 4) * 2.4, Math.sin((i * Math.PI) / 4) * 2.4];
    ropes.push(
      tube(
        [
          [0, 4.1, 0],
          [c, 0.1, s],
        ],
        0.025,
        1,
      ),
    );
  }
  for (const up of [0.25, 0.45, 0.65, 0.82]) {
    const round = Array.from({ length: 9 }, (_, i) => {
      const out = 2.4 * (1 - up);
      return [Math.cos((i * Math.PI) / 4) * out, 4.1 * up, Math.sin((i * Math.PI) / 4) * out];
    });
    ropes.push(tube(round, 0.02, 24));
  }
  ropes.push(new THREE.CylinderGeometry(0.07, 0.07, 4.4, 8).translate(0, 2.2, 0));
  const red = new THREE.MeshStandardMaterial({ color: 0xc8382c, roughness: 0.6 });
  furnish(group, joined(ropes), red, [[33, GROUND + 0.2, 27]]);

  // The fence of short round posts by the street, with a gap for the gate.
  const posts = [];
  for (let x = -45; x < 12; x += 0.42) if (x < 5 || x > 11) posts.push([x, GROUND + 0.55, -9.4]);
  const post = new THREE.CylinderGeometry(0.06, 0.07, 0.9, 6);
  furnish(group, post, new THREE.MeshStandardMaterial({ color: 0x2c2f2e, roughness: 0.8 }), posts);

  group.add(
    planted(
      [
        [-23, 24, 2.6],
        [31, 16.5, 3],
        [40, 26, 2.8],
        [-34, 23, 3],
        [-40, 17, 2.4],
      ],
      6,
    ),
  );
  const street = [];
  for (let x = -130; x <= 140; x += 18) street.push([x, -12.6]);
  group.add(streetLamps([...street, [6, 20], [27, 22], [-15, 22.5]]));
}

export function buildSchool() {
  const group = new THREE.Group();

  // The yard and the pavement in front of it, lighter than the streets.
  const yard = surface("pavement", 2.4);
  block(group, yard, [112, 0.2, 54], [4, 0, 14], yard);
  const street = surface("asphalt", 5);
  block(group, street, [700, 0.16, 13], [4, 0, -20], street);
  const kerb = surface("pavement", 2.4);
  block(group, kerb, [700, 0.24, 5], [4, 0, -29.5], kerb);
  many(
    group,
    WHITE,
    Array.from({ length: 80 }, (_, i) => [2.4, 0.02, 0.14, (i - 40) * 7, 0.18, -20]),
  );

  // The low wing. It is a little higher at the far end, and the band follows the step.
  block(group, RED_BRICK, [8.6, 4.48, 8.6], [0, 0, 0]);
  block(group, RED_BRICK, [15, 4.9, 12], [-11.9, 0, 1]);
  block(group, RED_BRICK, [26, 6.6, 15], [-32.4, 0, 2.5]);
  const band = (length, x, y, z) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(length, 1.1, 0.3), colouredBand(length));
    mesh.position.set(x, GROUND + y, z);
    group.add(mesh);
  };
  band(23.8, -7.6, 3.95, -5.15);
  band(26.2, -32.4, 6.1, -5.15);

  // The tall building at the back of the yard, with a smaller floor on top.
  const tall = { from: 1, to: 19, front: 24, back: 37 };
  block(group, RED_BRICK, [18, 18.6, 13], [10, 0, 30.5]);
  block(group, RED_BRICK, [10, 1.2, 9], [10, 18.6, 30.5]);

  // The newer house: two floors with large windows, and its screen towards the street.
  const bricks = oldBricks();
  block(group, bricks, [11, 7.4, 14], [20, 0, 2]);

  // The neighbour is a block of flats, and its bare white gable is seen above the school.
  block(
    group,
    surface("brick", 1.7, { bumps: "brick-bumps", color: 0xffa98c }),
    [26, 19, 12],
    [39.2, 0, 1],
  );
  block(group, WHITE, [0.3, 19, 12], [26.1, 0, 1]);

  many(group, LIT, [
    ...windowsOn({ ...tall, floors: 5, low: 2.6, front: tall.front, back: tall.back }),
    ...windowsOn({ from: 27, to: 52, floors: 5, low: 2.6, front: -5.02, back: 7.02 }),
    // The large panes of the newer house, side by side.
    ...[0, 1, 2, 3, 4].flatMap((i) => [
      [1.6, 2.3, 0.12, 16.7 + i * 1.65, 5.2, -5.02],
      [1.8, 2.5, 0.12, 16.3 + i * 1.85, 5.2, 9.02],
      [1.8, 2.6, 0.12, 16.3 + i * 1.85, 1.8, 9.02],
    ]),
  ]);

  // The screen: bars all the way across, close together below, and open where it rises above the roof.
  const bars = [];
  for (let y = 0.3; y < 3.6; y += 0.3) bars.push([13, 0.2, 0.1, 19, y, -6.2]);
  for (let y = 3.8; y < 10.2; y += 0.55) bars.push([7.6, 0.14, 0.1, 17, y, -6.2]);
  for (let x = 13.2; x < 25.6; x += 1.9)
    bars.push([0.14, x < 21 ? 10 : 3.6, 0.14, x, x < 21 ? 5 : 1.8, -6.2]);
  // Two outside stairs down to the yard.
  for (let step = 0; step < 14; step++) {
    const y = 3.7 - step * 0.27;
    bars.push(
      [1.6, 0.08, 0.34, 13.6, y, -2 + step * 0.42],
      [0.42, 0.08, 1.5, 25 - step * 0.5, y, 10],
    );
    bars.push([0.06, 1, 0.06, 12.8, y + 0.5, -2 + step * 0.42]);
  }
  many(group, STEEL, bars);
  // The plates with small holes that the screen is made of. You can just see through them.
  const plate = new THREE.MeshStandardMaterial({
    color: 0x5a2f29,
    roughness: 0.7,
    transparent: true,
    opacity: 0.55,
  });
  block(group, plate, [13, 3.5, 0.04], [19, 0.1, -6.12], plate);
  block(group, plate, [7.6, 2.2, 0.04], [17, 3.6, -6.12], plate);

  brickwork(group, tall);
  outside(group);
  return group;
}

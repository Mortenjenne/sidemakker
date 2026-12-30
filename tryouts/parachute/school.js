// The school beside the lake, modelled on photographs taken from the street, on the outlines that
// OpenStreetMap has of its houses: a tall factory-like brick building at the back of the yard, a low
// wing and a hall with coloured bands along the top, and a newer house of old bricks behind a screen
// of rusty steel. The classroom is at the top of the tall building, and the roof above it is open.
// The street and the lake are at -z. Everything is in metres.
import * as THREE from "three";
import { joined, many as furnish, tube } from "./furniture.js";
import { planted, streetLamps } from "./nature.js";
import { GROUND, random, surface } from "./look.js";

const STEEL = new THREE.MeshStandardMaterial({ color: 0x3f231d, roughness: 0.75 });
const FLAT_ROOF = new THREE.MeshStandardMaterial({ color: 0x53565a, roughness: 0.95 });
const bricks = (r, g, b) =>
  surface("brick", 1.5, { bumps: "brick-bumps", color: new THREE.Color(r, g, b) });
/** The school's own brick, more orange than the neighbour's. */
const RED_BRICK = bricks(2.1, 1.25, 0.95);
const DEEP = bricks(1.35, 0.8, 0.62);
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
/** Large panes with thin dark frames. */
const GLASS = new THREE.MeshStandardMaterial({
  color: 0x9a8f86,
  emissive: 0xffc98a,
  emissiveIntensity: 0.55,
  roughness: 0.08,
  metalness: 0.3,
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

/** Upright fields of white, grey, red, green and pink, as wide as they happened to be. */
function colouredBand(length, seed) {
  const next = random(seed);
  const colours = [
    "#d9d6d2",
    "#b4222f",
    "#cbbfb9",
    "#c4bdb9",
    "#2f7f70",
    "#766c69",
    "#d98a68",
    "#86201f",
    "#a9b9bd",
    "#cdb4ad",
    "#4c504d",
    "#b4222f",
    "#7fb0a6",
  ];
  const wide = Math.round(length * 32);
  const map = picture(wide, 8, (draw) => {
    let before = -1;
    for (let x = 0; x < wide;) {
      const field = 14 + next() * 48;
      let pick = Math.floor(next() * colours.length);
      if (pick === before) pick = (pick + 1) % colours.length;
      before = pick;
      draw.fillStyle = colours[pick];
      draw.fillRect(x, 0, field, 8);
      draw.fillStyle = "#6d6765";
      draw.fillRect(x, 0, 1, 8);
      x += field;
    }
  });
  return new THREE.MeshStandardMaterial({ map, roughness: 0.6 });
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
  row(9, 35, 20, 0.2);
  row(-12, -51.5, 5, Math.PI / 2);
  row(6.9, -10.5, 6, 1.2);
  row(22, -29.6, 24, 0.1);
  furnish(
    group,
    bicycle(),
    new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.4 }),
    bikes,
    [0x20242a, 0xb23a30, 0x2f6f8f, 0xd9d4c8, 0x3f7d5a, 0x20242a, 0xe0a62e, 0x6e7c8c],
  );

  // Lines for a ball game, and the goal posts.
  const lines = [];
  for (const x of [10.5, 19.5]) lines.push([0.09, 0.012, 16, x, 0.215, 21]);
  for (const z of [13, 21, 29]) lines.push([9, 0.012, 0.09, 15, 0.215, z]);
  many(group, WHITE, lines);
  const goal = tube(
    [
      [-1.4, 0, 0],
      [-1.4, 2, 0],
      [1.4, 2, 0],
      [1.4, 0, 0],
    ],
    0.05,
    40,
  );
  furnish(group, goal, new THREE.MeshStandardMaterial({ color: 0xf0eee8, roughness: 0.5 }), [
    [15, GROUND + 0.2, 13],
    [15, GROUND + 0.2, 29],
  ]);

  // Table tennis, as in the photograph from inside, and benches around the trees.
  const top = new THREE.MeshStandardMaterial({ color: 0x2f6fa8, roughness: 0.6 });
  block(group, top, [2.74, 0.06, 1.52], [13, 0.93, 8], top);
  block(group, WHITE, [0.02, 0.15, 1.7], [13, 0.99, 8], WHITE);
  many(group, STEEL, [
    [0.1, 0.75, 1.2, 12, 0.57, 8],
    [0.1, 0.75, 1.2, 14, 0.57, 8],
  ]);
  const seats = [];
  for (const [x, z] of [
    [18, 5],
    [18, 9],
    [20.5, 0],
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
  furnish(group, joined(ropes), red, [[19, GROUND + 0.2, -5]]);

  // Short upright planks of uneven height along the walls, as a fence for the ivy.
  const planks = [];
  for (let x = -18; x < 5.6; x += 0.23) {
    if (next() < 0.16) continue;
    const high = 0.65 + next() * 0.5;
    planks.push([0.13, high, 0.06, x, 0.2 + high / 2, -29.5 - next() * 0.08]);
  }
  many(group, new THREE.MeshStandardMaterial({ color: 0x4a5350, roughness: 0.9 }), planks);
  const ivy = [];
  for (let i = 0; i < 420; i++) {
    const stem = -2.4 - Math.floor(next() * 7) * 2.4;
    const up = next() ** 1.5 * 4;
    ivy.push([
      stem + (next() - 0.5) * (0.5 + up * 0.5),
      GROUND + 0.4 + up,
      -28.98,
      next() * 6,
      0.5 + next(),
    ]);
  }
  const leaf = new THREE.IcosahedronGeometry(0.13, 0).scale(1, 1, 0.4);
  furnish(
    group,
    leaf,
    new THREE.MeshStandardMaterial({ roughness: 0.9 }),
    ivy,
    [0x55663a, 0x6b7a45, 0x8a6a3a],
  );

  // The tall mast of crossed steel that carries the wires over the street.
  const mast = [];
  for (const [a, b] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
    mast.push(
      tube(
        [
          [a * 0.22, 0, b * 0.22],
          [a * 0.13, 13, b * 0.13],
        ],
        0.025,
        1,
      ),
    );
  for (let y = 0; y < 13; y += 0.55) {
    const w = 0.22 - y * 0.007;
    mast.push(
      tube(
        [
          [-w, y, -w],
          [w, y + 0.55, -w],
        ],
        0.014,
        1,
      ),
      tube(
        [
          [w, y, w],
          [-w, y + 0.55, w],
        ],
        0.014,
        1,
      ),
    );
  }
  furnish(
    group,
    joined(mast),
    new THREE.MeshStandardMaterial({ color: 0x5d625f, roughness: 0.6, metalness: 0.4 }),
    [[2.2, GROUND + 0.1, -32]],
  );

  group.add(
    planted(
      [
        [11.5, 3, 2.2],
        [20, 12, 2.6],
        [20.5, 26, 2.4],
        [12, 36, 2.6],
      ],
      true,
    ),
    streetLamps([
      [9.6, -11],
      [21.6, 3],
      [21.6, 20],
    ]),
  );
}

const frame = new THREE.MeshStandardMaterial({ color: 0xd8d4cf, roughness: 0.6 });

/** The coloured band along the top of a wall. `turn` is 0 for the street and 1 for a side. */
function band(group, [x, y, z], length, turn, seed) {
  const isSide = turn === 1;
  const at = (high, thick) => (isSide ? [thick, high, length] : [length, high, thick]);
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(length, 0.94, 0.12),
    colouredBand(length, seed),
  );
  mesh.position.set(x, GROUND + y, z);
  mesh.rotation.y = isSide ? Math.PI / 2 : Math.PI;
  mesh.castShadow = true;
  group.add(mesh);
  // Held by a pale metal edge above and below.
  for (const edge of [-0.5, 0.5])
    block(group, frame, at(0.07, 0.17), [x, y + edge - 0.035, z], frame);
}

/** The low wing by the gate, and the hall beside it with its row of upright ribs. */
function halls(group) {
  block(group, RED_BRICK, [7, 2.2, 20.6], [2.45, 0, -18.45]);
  block(group, FLAT_ROOF, [6.8, 0.75, 20.4], [2.45, 2.2, -18.45]);
  band(group, [2.45, 2.65, -28.8], 7.15, 0, 29);
  band(group, [5.99, 2.65, -18.45], 20.7, 1, 31);
  // A lower house joins them to the tall building.
  block(group, RED_BRICK, [13.2, 3.1, 3.8], [-0.7, 0, -6.3]);

  const HALL = { from: -14.1, to: -1.2, front: -28.9, back: -8.2, high: 5.75 };
  const [wide, deep] = [HALL.to - HALL.from, HALL.back - HALL.front];
  const [x, z] = [(HALL.from + HALL.to) / 2, (HALL.front + HALL.back) / 2];
  block(group, RED_BRICK, [wide - 0.7, HALL.high, deep], [x - 0.35, 0, z]);
  block(group, FLAT_ROOF, [wide - 0.5, 0.85, deep - 0.3], [x - 0.25, HALL.high, z]);
  block(group, RED_BRICK, [0.7, HALL.high, 2.2], [HALL.to - 0.35, 0, HALL.front + 1.1]);
  block(group, RED_BRICK, [3.9, HALL.high, 10.6], [-16.05, 0, -23.6]);
  block(group, FLAT_ROOF, [3.7, 0.85, 10.4], [-16.05, HALL.high, -23.6]);
  band(group, [x - 1.95, HALL.high + 0.5, HALL.front - 0.05], wide + 4, 0, 37);
  band(group, [HALL.to + 0.05, HALL.high + 0.5, z], deep, 1, 41);
  // Between the ribs there is dark glass, set back from the wall.
  const glass = new THREE.MeshStandardMaterial({
    color: 0x1a2028,
    emissive: 0xffb765,
    emissiveIntensity: 0.25,
    roughness: 0.1,
    metalness: 0.4,
  });
  block(group, glass, [0.1, 2.5, deep - 2.4], [HALL.to - 0.6, 3.2, z + 1.1], glass);
  const ribs = [];
  for (let at = HALL.front + 2.7; at < HALL.back; at += 1.1)
    ribs.push([0.75, 2.6, 0.42, HALL.to - 0.36, HALL.high - 1.3, at]);
  many(group, RED_BRICK, ribs);
  const lights = [-25, -20, -15];
  many(
    group,
    frame,
    lights.map((at) => [4.2, 0.5, 2.2, x, 6.8, at]),
  );
  many(
    group,
    LIT,
    lights.map((at) => [3.8, 0.56, 1.8, x, 6.8, at]),
  );
}

/** The tall building. Its narrow end is towards the street, nearly without windows. */
function tower(group) {
  const [x, front, wide, deep, attic, high] = [-0.06, -4.4, 16.2, 37.6, -GROUND - 0.05, 19.7];
  const [side, middle] = [wide / 2, front + deep / 2];
  block(group, RED_BRICK, [wide, attic, deep], [x, 0, middle]);
  // The top floor goes all the way around the open classroom.
  const [left, right, back] = [-4.3, 4.3, 4.3];
  const up = high - attic;
  block(group, RED_BRICK, [right - left, up, 0.12], [0, attic, front + 0.06]);
  block(group, RED_BRICK, [left - x + side, up, deep], [(left + x - side) / 2, attic, middle]);
  block(group, RED_BRICK, [x + side - right, up, deep], [(x + side + right) / 2, attic, middle]);
  const rest = front + deep - back;
  block(group, RED_BRICK, [right - left + 0.2, up, rest], [0, attic, back + rest / 2]);
  // A wide ledge under the top floor, and a thin edge along the roof.
  const ledge = (out, thick, y) => {
    const [w, d] = [wide + out * 2, deep + out * 2];
    for (const end of [-1, 1]) {
      block(group, DEEP, [w, thick, out + 0.05], [x, y, middle + (end * (d - out)) / 2], DEEP);
      block(group, DEEP, [out + 0.05, thick, d], [x + (end * (w - out)) / 2, y, middle], DEEP);
    }
  };
  ledge(0.38, 0.3, 17.2);
  ledge(0.22, 0.25, 16.9);
  ledge(0.2, 0.2, high - 0.12);
  ledge(0.07, 0.16, 13);
  ledge(0.07, 0.16, 5.5);
  // Pipes, chimneys and windows in the roof behind the classroom.
  block(group, RED_BRICK, [1.4, 1.5, 0.9], [x + 1.6, high, 7.5]);
  block(group, RED_BRICK, [1.2, 1.3, 0.8], [x - 5, high, 20]);
  block(group, frame, [2.6, 1.1, 1.8], [x + 4.6, high, 16], frame);
  block(group, frame, [0.5, 0.9, 0.5], [x - 6, high, 9], frame);
  const roofLights = [12, 19, 26].flatMap((z) => [
    [1.6, 0.35, 2.6, x - 2.4, high + 0.15, z],
    [1.6, 0.35, 2.6, x + 1.6, high + 0.15, z + 1.5],
  ]);
  many(group, frame, roofLights);
  many(
    group,
    LIT,
    roofLights.map(([w, h, d, ...at]) => [w - 0.3, h + 0.05, d - 0.3, ...at]),
  );

  // A raised frame around the one row of windows, with a small point on each side.
  const floors = [7.6, 11.3, 14.9];
  many(group, DEEP, [
    [0.5, 12.6, 0.3, x - 2.2, 6.7, front - 0.12],
    [0.5, 12.6, 0.3, x + 2.2, 6.7, front - 0.12],
    ...[-2.2, 2.2].flatMap((at) => [
      [0.8, 0.5, 0.4, x + at, 13, front - 0.14],
      [0.35, 0.5, 0.36, x + at, 13.45, front - 0.13],
    ]),
    ...[-1, 1].map((end) => [0.7, 16.9, 0.2, x + end * (side - 0.35), 8.45, front - 0.08]),
    ...floors.map((y) => [2.3, 0.2, 0.34, x, y - 1.35, front - 0.12]),
    ...floors.map((y) => [2.3, 0.22, 0.3, x, y + 1.32, front - 0.1]),
  ]);
  many(group, LIT, [
    [1.75, 2.4, 0.12, x, 7.6, front - 0.02],
    [1.75, 2.4, 0.12, x, 11.3, front - 0.02],
    [1.25, 2.2, 0.12, x, 14.9, front - 0.02],
    ...[-3.6, 0, 3.6].map((at) => [1.15, 1.25, 0.12, x + at, 18.4, front - 0.02]),
    // The long sides are what one would expect of an old factory.
    ...[-1, 1].flatMap((end) =>
      Array.from({ length: 60 }, (_, i) => [
        0.12,
        i < 48 ? 2.2 : 1.25,
        1.45,
        x + end * (side + 0.02),
        i < 48 ? 2.4 + Math.floor(i / 12) * 3.9 : 18.4,
        front + 2 + (i % 12) * 3.06,
      ]),
    ),
  ]);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.95, 0.1), colouredBand(9, 43));
  stripe.position.set(x + 5.1, GROUND + 10.9, front - 0.05);
  group.add(stripe);
}

const pane = (from, to, low, high, at) => {
  const count = Math.max(1, Math.round((to - from) / 1.4));
  return Array.from({ length: count }, (_, i) => {
    const one = (to - from) / count;
    return [one - 0.1, high - low, 0.12, from + (i + 0.5) * one, (low + high) / 2, at];
  });
};

/** The newer house: steel plates around the ground floor, old bricks and large panes above. */
function newHouse(group) {
  const old = oldBricks();
  const HOUSE = { from: 8.2, to: 20.4, front: -4.2, back: 9 };
  const [x, z] = [(HOUSE.from + HOUSE.to) / 2, (HOUSE.front + HOUSE.back) / 2];
  const wide = HOUSE.to - HOUSE.from;
  block(group, old, [wide, 7.8, HOUSE.back - HOUSE.front], [x, 0, z]);
  const plates = new THREE.MeshStandardMaterial({
    map: picture(512, 256, (draw) => {
      draw.fillStyle = "#4a2820";
      draw.fillRect(0, 0, 512, 256);
      const next = random(71);
      for (let i = 0; i < 500; i++) {
        draw.fillStyle = `rgb(${90 + next() * 50} ${40 + next() * 25} 25 / 10%)`;
        draw.fillRect(next() * 512, next() * 256, 3 + next() * 30, 2 + next() * 40);
      }
      draw.fillStyle = "#1d0f0c";
      for (let n = 0; n < 8; n++) draw.fillRect(n * 64, 0, 2, 256);
      for (let n = 0; n < 3; n++) draw.fillRect(0, n * 85, 512, 2);
    }),
    roughness: 0.75,
  });
  // One opening for a window, and one for the way in on the right.
  for (const [left, right, [high, low]] of [
    [HOUSE.to, 18, [4.5, 0]],
    [18, 15.6, [1, 0]],
    [18, 15.6, [1.4, 3.1]],
    [15.6, 11.4, [4.5, 0]],
    [11.4, HOUSE.from - 0.5, [0.75, 3.75]],
  ]) {
    block(group, plates, [left - right, high, 0.12], [(left + right) / 2, low, -5.05], plates);
  }
  block(group, plates, [0.12, 4.5, 0.9], [HOUSE.to - 0.06, 0, -4.6], plates);
  block(group, plates, [0.12, 0.75, 8], [HOUSE.from - 0.5, 3.75, -1], plates);
  block(group, STEEL, [wide + 0.5, 0.14, 1], [x - 0.25, 4.4, -4.6], STEEL);
  block(group, STEEL, [1.4, 0.14, 8], [HOUSE.from - 0.1, 4.4, -1], STEEL);

  many(group, GLASS, [
    ...pane(16.4, 19.9, 4.9, 7.1, HOUSE.front - 0.02),
    ...pane(10.2, 13, 4.9, 7.1, HOUSE.front - 0.02),
    ...pane(15.7, 17.9, 1.1, 3, HOUSE.front - 0.02),
    ...pane(8.7, 11.3, 0.3, 3.4, HOUSE.front - 0.02),
    ...pane(8.7, 19.9, 0.3, 3.5, HOUSE.back + 0.02),
    ...pane(8.7, 19.9, 4.3, 7.1, HOUSE.back + 0.02),
  ]);
  lattice(group);
}

/** An open box of bars that begins above the plates and ends well above the roof. */
function lattice(group) {
  const [left, right, front, back] = [16.6, 7.8, -5.1, -1.2];
  const [low, top] = [4.5, 9.5];
  const bars = [];
  for (let y = low; y < 7.2; y += 0.34)
    bars.push(
      [left - right, 0.1, 0.05, (left + right) / 2, y, front],
      [0.05, 0.1, back - front, right, y, (front + back) / 2],
    );
  for (let y = 7.4; y <= top; y += 0.52)
    bars.push(
      [left - right, 0.14, 0.07, (left + right) / 2, y, front],
      [0.07, 0.14, back - front, right, y, (front + back) / 2],
      [0.07, 0.14, back - front, left, y, (front + back) / 2],
    );
  for (let x = right; x <= left + 0.1; x += (left - right) / 4)
    bars.push([0.13, top - low, 0.13, x, (low + top) / 2, front]);
  for (const x of [left, right]) bars.push([0.13, top - low, 0.13, x, (low + top) / 2, back]);
  // Stairs from the balcony down into the yard, along the side of the house.
  for (let step = 0; step < 17; step++) {
    const [y, z] = [4.3 - step * 0.25, 3 + step * 0.32];
    bars.push([1.2, 0.05, 0.32, 7.5, y, z]);
    for (const x of [6.9, 8.1])
      bars.push([0.04, 1, 0.04, x, y + 0.5, z], [0.05, 0.05, 0.36, x, y + 1, z]);
  }
  many(group, STEEL, bars);
  const mesh = new THREE.MeshStandardMaterial({
    color: 0x4a2820,
    roughness: 0.8,
    transparent: true,
    opacity: 0.42,
  });
  block(group, mesh, [left - right, 2.7, 0.02], [(left + right) / 2, low, front + 0.04], mesh);
}

/** The house next door: five floors with pale stone bands, and a bare white gable. */
function neighbour(group) {
  const [from, to, front, back, eaves] = [20.6, 40.4, -5, 7, 17];
  const wide = to - from;
  const [x, z] = [(from + to) / 2, (front + back) / 2];
  const stone = new THREE.MeshStandardMaterial({ color: 0xcfc3ab, roughness: 0.9 });
  block(group, bricks(1.7, 0.95, 0.75), [wide, eaves, back - front], [x, 0, z]);
  block(group, stone, [wide, 3.9, 0.2], [x, 0, front - 0.06], stone);
  const lines = [];
  for (let floor = 0; floor < 4; floor++)
    for (const y of [0, 1.05, 2.1])
      lines.push([wide, 0.16, 0.14, x, 4.6 + floor * 3.2 + y, front - 0.04]);
  lines.push([wide, 0.5, 0.7, x, eaves - 0.1, front - 0.2]);
  const panes = [];
  for (let i = 0; i < 7; i++)
    for (let floor = 0; floor < 5; floor++) {
      const [at, y] = [from + 1.9 + i * 2.7, 2 + floor * 3.2 + (floor ? 0.25 : 0)];
      panes.push([1.15, 1.95, 0.14, at, y, front - 0.14]);
      lines.push(
        [1.6, 0.2, 0.24, at, y + 1.15, front - 0.12],
        [1.5, 0.14, 0.24, at, y - 1.06, front - 0.12],
      );
      if (floor === 2)
        lines.push(
          [1.2, 0.18, 0.24, at, y + 1.33, front - 0.12],
          [0.6, 0.16, 0.24, at, y + 1.49, front - 0.12],
        );
    }
  many(group, stone, lines);
  many(group, LIT, panes);

  // The gable leans back twice towards the ridge, as a mansard roof does.
  const outline = [
    [front, 0],
    [back, 0],
    [back, eaves],
    [back - 1.7, eaves + 3.2],
    [z, eaves + 4.3],
    [front + 1.7, eaves + 3.2],
    [front, eaves],
  ];
  const shape = new THREE.Shape(outline.map(([a, b]) => new THREE.Vector2(-a, b)));
  const wall = (material, thick, at, grow = 1) => {
    const solid = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false });
    const mesh = new THREE.Mesh(solid.rotateY(Math.PI / 2).scale(1, grow, 1), material);
    mesh.position.set(at, GROUND, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  const slate = new THREE.MeshStandardMaterial({ color: 0x3f454d, roughness: 0.8 });
  wall(WHITE, 0.3, from - 0.32, 1.012);
  const roof = new THREE.Shape(outline.slice(2).map(([a, b]) => new THREE.Vector2(-a, b)));
  const top = new THREE.Mesh(
    new THREE.ExtrudeGeometry(roof, { depth: wide, bevelEnabled: false }).rotateY(Math.PI / 2),
    slate,
  );
  top.position.set(from, GROUND, 0);
  group.add(top);
}

/** Moves something that was measured somewhere else to its place on the map. */
function moved(build, position, turn = 0, scale = [1, 1, 1]) {
  const [inner, outer] = [new THREE.Group(), new THREE.Group()];
  build(inner);
  outer.add(inner);
  outer.position.set(...position);
  outer.rotation.y = turn;
  outer.scale.set(...scale);
  return outer;
}

export function buildSchool() {
  const group = new THREE.Group();
  const yard = surface("pavement", 2.4);
  block(group, yard, [41, 0.2, 66], [2.6, 0, 3.6], yard);
  halls(group);
  tower(group);
  group.add(
    moved(newHouse, [5.72, GROUND * (1 - 0.833), -22.98], 0, [0.705, 0.833, 1.1]),
    // The street turns a little here, and the flats next door follow it.
    moved(
      (inner) => {
        neighbour(inner);
        inner.position.set(-20.6, 0, 5);
      },
      [20.4, 0, -26.6],
      -0.16,
    ),
  );
  // The rest of the flats next door, around the yard.
  const flats = bricks(0.95, 0.85, 0.7);
  block(group, flats, [11.5, 16.5, 19], [34.6, 0, -4.6]);
  block(group, flats, [17, 16.5, 12], [32, 0, 11.8]);
  const panes = Array.from({ length: 50 }, (_, i) => {
    const y = 2.2 + Math.floor(i / 10) * 3.25;
    const n = i % 10;
    return n < 6
      ? [0.12, 1.7, 1.1, 28.82, y, -12.6 + n * 3]
      : [0.12, 1.7, 1.1, 23.47, y, 7.2 + (n - 6) * 3];
  });
  many(group, LIT, panes);
  outside(group);
  return group;
}

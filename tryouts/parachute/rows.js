// The old workers' row houses beside the school: twenty rows of narrow yellow brick houses with red
// bands, slate roofs and a gable in every roof, small gardens in front and yards behind.
import * as THREE from "three";
import { joined, many } from "./furniture.js";
import { GROUND, random } from "./look.js";
import { crown, foliage, planted } from "./nature.js";

/** One house is about this wide. The number in a row decides exactly how wide. */
const WIDE = 6.1;
const DEEP = 8;
const EAVES = 6.5;
const RIDGE = 10.4;
/** The gable in the front: how wide it is, and how high its walls and its point are. */
const GABLE = { wide: 2.7, walls: 8, point: 9.9 };
const GARDEN = 3.6;

/** A front or a back drawn as a picture, and the same picture with only the light in the windows. */
function facade(paint, wide, high) {
  const PX = 512 / WIDE;
  const [day, light] = [0, 1].map((n) => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 1024;
    const draw = canvas.getContext("2d");
    draw.scale(canvas.width / wide, canvas.height / high);
    // Up is up, and everything is in metres from here.
    draw.translate(0, high);
    draw.scale(1, -1);
    if (n === 1) {
      draw.fillStyle = "#000";
      draw.fillRect(0, 0, wide, high);
    }
    return draw;
  });
  const next = random(33);
  day.fillStyle = "#b99a63";
  day.fillRect(0, 0, wide, high);
  for (let y = 0; y < high; y += 0.075)
    for (let x = -0.24; x < wide; x += 0.24) {
      const shade = 0.86 + next() * 0.24;
      day.fillStyle = `rgb(${190 * shade} ${154 * shade} ${96 * shade})`;
      day.fillRect(x + (Math.round(y / 0.075) % 2) * 0.12, y, 0.24 - 1 / PX, 0.075 - 0.9 / PX);
    }
  const red = "#94422c";
  const bar = (x, y, w, h, colour = red) => {
    day.fillStyle = colour;
    day.fillRect(x, y, w, h);
  };
  /** A window with a red arch above it, a sill, a white frame and four panes. */
  const pane = (x, y, w, h, lit) => {
    day.fillStyle = red;
    day.beginPath();
    day.moveTo(x - w / 2 - 0.12, y + h - 0.02);
    day.quadraticCurveTo(x, y + h + 0.22, x + w / 2 + 0.12, y + h - 0.02);
    day.lineTo(x + w / 2 + 0.16, y + h + 0.24);
    day.quadraticCurveTo(x, y + h + 0.5, x - w / 2 - 0.16, y + h + 0.24);
    day.fill();
    bar(x - w / 2 - 0.08, y - 0.1, w + 0.16, 0.1, "#8b8478");
    bar(x - w / 2, y, w, h + 0.07, "#ece8dd");
    for (const side of [-1, 1])
      for (const [low, tall] of [
        [0.07, h * 0.62],
        [h * 0.7, h * 0.27],
      ]) {
        const left = side < 0 ? x - w / 2 + 0.07 : x + 0.03;
        bar(left, y + low, w / 2 - 0.1, tall, "#1c242e");
        if (!lit) continue;
        light.fillStyle = lit > 1 ? "#ffcb78" : "#9a5b2a";
        light.fillRect(left, y + low, w / 2 - 0.1, tall);
      }
  };
  paint({ bar, pane, red });
  const [map, emissiveMap] = [day, light].map(({ canvas }) => {
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  });
  return new THREE.MeshStandardMaterial({
    map,
    emissiveMap,
    emissive: 0xffffff,
    emissiveIntensity: 1.3,
    roughness: 0.92,
  });
}

/** The red lines of bricks that run along the whole row, and the dark foot of the wall. */
function bands({ bar }, wide) {
  bar(0, 0, wide, 0.55, "#6f6a62");
  for (const y of [0.95, 2.95, 3.15, 4.15, 5.95]) bar(0, y, wide, 0.09);
  // Teeth of brick under the roof.
  bar(0, 6.2, wide, 0.3, "#a98b58");
  for (let x = 0; x < wide; x += 0.3) bar(x, 6.2, 0.15, 0.18);
}

const front = (door, lit) =>
  facade(
    (kit) => {
      const { bar, pane } = kit;
      bands(kit, WIDE);
      // A panelled door with a light above it, two steps up.
      bar(0.62, 0.2, 1.16, 2.62, "#94422c");
      bar(0.7, 0.3, 1, 2.44, "#ece8dd");
      bar(0.76, 0.3, 0.88, 1.95, door);
      for (const y of [0.45, 1.3])
        for (const x of [0.84, 1.24]) bar(x, y, 0.32, y > 1 ? 0.8 : 0.65, "#00000038");
      bar(0.76, 2.32, 0.88, 0.36, "#e7b565");
      bar(0.5, 0, 1.4, 0.3, "#a39d92");
      pane(3.1, 1.2, 1.05, 1.5, lit % 3);
      pane(4.85, 1.2, 1.05, 1.5, lit % 2 ? 2 : 0);
      pane(1.2, 4.3, 1, 1.4, (lit + 1) % 3);
      pane(3.05, 4.3, 1, 1.4, (lit + 2) % 3);
      pane(4.9, 4.3, 1, 1.4, lit % 2);
    },
    WIDE,
    EAVES,
  );

const back = () =>
  facade(
    (kit) => {
      const { bar, pane } = kit;
      bar(0, 0, WIDE, 0.45, "#6f6a62");
      bar(0, 3.1, WIDE, 0.09);
      bar(4.5, 0.25, 0.95, 2.1, "#47604f");
      pane(1.2, 1.2, 1, 1.35, 2);
      pane(3.1, 1.2, 1, 1.35, 0);
      pane(1.4, 4.3, 1, 1.35, 0);
      pane(4.5, 4.3, 1, 1.35, 1);
    },
    WIDE,
    EAVES,
  );

const gable = () =>
  facade(
    (kit) => {
      kit.bar(0, 0.1, GABLE.wide, 0.09);
      kit.bar(0, 1.75, GABLE.wide, 0.09);
      kit.pane(GABLE.wide / 2, 0.35, 1.15, 1.25, 2);
      kit.bar(GABLE.wide / 2 - 0.18, 2.3, 0.36, 0.36);
    },
    GABLE.wide,
    GABLE.point - EAVES,
  );

/** Triangles from corners in metres. The picture is laid on by `lay`. */
function shaped(triangles, lay) {
  const shape = new THREE.BufferGeometry();
  const points = triangles.flat(2);
  shape.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  const uv = triangles.flat().flatMap(lay);
  shape.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  shape.computeVertexNormals();
  return shape;
}
const square = (a, b, c, d) => [
  [a, b, c],
  [a, c, d],
];

/** All of these look towards +x, with the row along z and the middle of the house in (0, 0). */
const [HALF, SIDE] = [DEEP / 2, WIDE / 2];
const onWall = ([, y, z]) => [0.5 - z / WIDE, y / EAVES];

function wall(at, isBack, isMirrored) {
  const corners = square([at, 0, SIDE], [at, 0, -SIDE], [at, EAVES, -SIDE], [at, EAVES, SIDE]);
  const shape = shaped(corners, isMirrored ? ([x, y, z]) => onWall([x, y, -z]) : onWall);
  return isBack ? shape.rotateY(Math.PI) : shape;
}

function gableWall() {
  const { wide, walls, point } = GABLE;
  const [x, s] = [HALF + 0.06, wide / 2];
  return shaped(
    [
      ...square([x, EAVES - 0.1, s], [x, EAVES - 0.1, -s], [x, walls, -s], [x, walls, s]),
      [
        [x, walls, s],
        [x, walls, -s],
        [x, point, 0],
      ],
    ],
    ([, y, z]) => [0.5 - z / wide, (y - EAVES) / (point - EAVES)],
  );
}

/** The two sides of the main roof, and a small roof over the gable that runs back into it. */
function slates() {
  const [out, low] = [HALF + 0.28, EAVES - 0.22];
  const { wide, walls, point } = GABLE;
  const g = wide / 2 + 0.2;
  // How far in the main roof is as high as this.
  const inside = (y) => HALF - ((y - EAVES) / (RIDGE - EAVES)) * HALF;
  const f = HALF + 0.3;
  const w = walls - 0.2;
  return shaped(
    [
      ...square([out, low, SIDE], [out, low, -SIDE], [0, RIDGE, -SIDE], [0, RIDGE, SIDE]),
      ...square([-out, low, -SIDE], [-out, low, SIDE], [0, RIDGE, SIDE], [0, RIDGE, -SIDE]),
      ...square([f, w, g], [inside(w), w, g], [inside(point), point, 0], [f, point, 0]),
      ...square([inside(w), w, -g], [f, w, -g], [f, point, 0], [inside(point), point, 0]),
    ],
    ([x, y, z]) => [(z + (Math.abs(z) > 2 ? 0 : x)) / 2.4, (y + Math.abs(x) * 0.4) / 2.4],
  );
}

/** The sides of the gable, and white boards under the edge of its roof. */
function gableSides() {
  const { wide, walls, point } = GABLE;
  const s = wide / 2;
  const inside = HALF - ((walls - EAVES) / (RIDGE - EAVES)) * HALF;
  return shaped(
    [
      ...square([inside, EAVES, s], [HALF, EAVES, s], [HALF, walls, s], [inside, walls, s]),
      ...square([HALF, EAVES, -s], [inside, EAVES, -s], [inside, walls, -s], [HALF, walls, -s]),
      ...[1, -1].flatMap((side) => {
        const x = HALF + 0.31;
        const board = square(
          [x, walls - 0.2, side * (s + 0.2)],
          [x, point, 0],
          [x, point - 0.24, 0],
          [x, walls - 0.42, side * (s + 0.12)],
        );
        return side > 0 ? board.map(([a, b, c]) => [a, c, b]) : board;
      }),
    ],
    () => [0, 0],
  );
}

/** The end of a row has a wall of its own up to the ridge. */
function endWall() {
  const z = SIDE + 0.02;
  return shaped(
    [
      ...square([-HALF, 0, z], [HALF, 0, z], [HALF, EAVES, z], [-HALF, EAVES, z]),
      [
        [-HALF, EAVES, z],
        [HALF, EAVES, z],
        [0, RIDGE, z],
      ],
    ],
    ([x, y]) => [x / WIDE + 0.5, y / RIDGE],
  );
}

function slatePicture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const draw = canvas.getContext("2d");
  const next = random(19);
  draw.fillStyle = "#23272d";
  draw.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 16; y++)
    for (let x = -1; x < 12; x++) {
      const light = 50 + next() * 26;
      draw.fillStyle = `rgb(${light} ${light + 5} ${light + 14})`;
      draw.fillRect(x * 21.33 + (y % 2) * 10.6, y * 16, 20, 15);
    }
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.7 });
}

/** A small picture for hedges and boards. */
function patterned(ground, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const draw = canvas.getContext("2d");
  draw.fillStyle = ground;
  draw.fillRect(0, 0, 256, 128);
  paint(draw, random(29));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map, roughness: 1 });
}

/** Everything of one kind in all the rows, each in its own place. */
function placed(group, shape, material, places, colours) {
  const mesh = many(group, shape, material, places, colours);
  mesh.frustumCulled = false;
  return mesh;
}

export function buildRows(rows, detail) {
  const next = random(57);
  const group = new THREE.Group();
  const homes = [];
  const ends = [];
  const [hedges, fences, sheds, bushes, trees, steps, chimneys] = [[], [], [], [], [], [], []];
  for (const [ax, az, bx, bz, , side] of rows) {
    const [x0, z0, x1, z1] = [ax / 10, az / 10, bx / 10, bz / 10];
    const long = Math.hypot(x1 - x0, z1 - z0);
    const [dx, dz] = [(x1 - x0) / long, (z1 - z0) / long];
    // Towards the street: a right angle from the row, on the side the map gives.
    const [fx, fz] = [dz * side, -dx * side];
    const turn = Math.atan2(-fz, fx);
    const count = Math.max(1, Math.round(long / WIDE));
    const step = long / count;
    const at = (s, out, y = 0) => [x0 + dx * s + fx * out, GROUND + y, z0 + dz * s + fz * out];
    for (let i = 0; i < count; i++) {
      const s = (i + 0.5) * step;
      homes.push([...at(s, 0), turn, step / WIDE]);
      chimneys.push([...at(s + step / 2, -0.7, RIDGE + 0.25), turn]);
      // Each garden has hedges around it, with an opening to the door, and something of its own.
      const edge = HALF + GARDEN;
      hedges.push([...at(s + step / 2, HALF + GARDEN / 2, 0.45), turn + Math.PI / 2, 1]);
      const isHedge = next() < 0.6;
      (isHedge ? hedges : fences).push([...at(s + step * 0.12, edge, 0.45), turn, 1.02]);
      steps.push([...at(s - (i % 2 ? -1 : 1) * side * 1.85, HALF + 0.35, 0.12), turn]);
      for (let n = 0; n < 3; n++)
        bushes.push([
          ...at(s + (next() - 0.5) * 4.6, HALF + 0.7 + next() * 2.2, 0.35 + next() * 0.3),
          next() * 6,
          0.6 + next() * 0.9,
        ]);
      if (next() < 0.22) {
        const [x, , z] = at(s + (next() - 0.5) * 3, HALF + 2);
        trees.push([x, z, 1 + next() * 0.8]);
      }
      // Behind the house a board fence between the yards, and often a small shed.
      fences.push([...at(s + step / 2, -HALF - 1.9, 0.75), turn + Math.PI / 2, 0.8]);
      if (next() < 0.55) sheds.push([...at(s + 1.2, -HALF - 2.7, 1), turn]);
      if (next() < 0.14) {
        const [x, , z] = at(s - 1, -HALF - 2.4);
        trees.push([x, z, 1.4 + next() * 0.9]);
      }
      // In the middle of the street, where the cars go slowly, there are trees here and there.
      if (i % 4 === 2) {
        const [x, , z] = at(s, HALF + GARDEN + 1);
        trees.push([x, z, 1.9 + next() * 0.7]);
      }
    }
    ends.push(
      [...at(step / 2, 0), turn, side > 0 ? 1 : 0],
      [...at(long - step / 2, 0), turn, side > 0 ? 0 : 1],
    );
  }

  // Four fronts are enough: with the door to the left or to the right, and other doors and lights.
  const fronts = [
    front("#2f5546", 1),
    front("#6d2b28", 2),
    front("#27435f", 3),
    front("#3a3330", 4),
  ];
  const tints = [0xffffff, 0xf4e2c4, 0xffeed6, 0xe6d6bd, 0xfff6e6, 0xf2d9b4];
  fronts.forEach((material, n) => {
    const mine = homes.filter((_, i) => i % 4 === n);
    placed(group, wall(HALF, false, n % 2 === 1), material, mine, tints);
  });
  placed(group, wall(HALF, true, false), back(), homes, tints);
  placed(group, gableWall(), gable(), homes, tints);
  placed(group, slates(), slatePicture(), homes, [0xffffff, 0xe4e6ee, 0xf6ece6, 0xd9dde6]);
  const white = new THREE.MeshStandardMaterial({ color: 0xcfc4ae, roughness: 0.9 });
  placed(group, gableSides(), white, homes).castShadow = false;

  const plain = facade(
    ({ bar, pane }) => {
      bar(0, 0, WIDE, 0.55, "#6f6a62");
      for (const y of [0.95, 2.95, 3.15, 4.15, 5.95, 7.6]) bar(0, y, WIDE, 0.09);
      pane(2, 1.2, 0.8, 1.5, 2);
      pane(4.1, 4.3, 0.8, 1.4, 1);
      pane(WIDE / 2, 7, 0.75, 1.15, 2);
    },
    WIDE,
    RIDGE,
  );
  const far = endWall();
  const other = endWall().rotateY(Math.PI);
  const strip = (one) => ends.filter(([, , , , n]) => n === one).map((end) => end.slice(0, 4));
  placed(group, far, plain, strip(1));
  placed(group, other, plain, strip(0));

  const brick = new THREE.MeshStandardMaterial({ color: 0x9a5a40, roughness: 0.95 });
  const pots = [-0.25, 0.25].map((z) =>
    new THREE.CylinderGeometry(0.1, 0.12, 0.4, 6).translate(0, 0.95, z),
  );
  placed(group, joined([new THREE.BoxGeometry(0.55, 1.5, 1.1), ...pots]), brick, chimneys);
  const hedge = new THREE.BoxGeometry(0.55, 0.95, 3.5);
  const cut = patterned("#5b6f38", (draw, dice) => {
    for (let i = 0; i < 900; i++) {
      const light = 0.55 + dice() * 0.75;
      draw.fillStyle = `rgb(${86 * light} ${108 * light} ${50 * light})`;
      draw.fillRect(dice() * 256, dice() * 128, 7, 5);
    }
  });
  placed(group, hedge, cut, hedges, [0xb9c79a, 0xd6d6a8, 0x9db488]);
  const boards = patterned("#5a534a", (draw, dice) => {
    for (let x = 0; x < 256; x += 12.8) {
      const light = 190 + dice() * 60;
      draw.fillStyle = `rgb(${light} ${light} ${light})`;
      draw.fillRect(x, 0, 11, 128);
    }
    draw.fillStyle = "#00000022";
    draw.fillRect(0, 24, 256, 10);
    draw.fillRect(0, 96, 256, 10);
  });
  placed(
    group,
    new THREE.BoxGeometry(0.06, 1, 4.2),
    boards,
    fences,
    [0x8a7a62, 0xb9b3a4, 0x5d6a5c],
  );
  placed(group, new THREE.BoxGeometry(2, 2, 2.2), boards, sheds, [0x6a5a48, 0x4f5f58, 0x7a3b30]);
  const stone = new THREE.MeshStandardMaterial({ color: 0x9c978d, roughness: 0.95 });
  placed(group, new THREE.BoxGeometry(0.8, 0.26, 1.3), stone, steps);
  const few = detail.glow ? bushes : bushes.filter((_, i) => i % 3 === 0);
  const flowers = [0x55702f, 0x6f7f3a, 0x9a5a68, 0x42582a, 0xa8883e, 0x4f6a35];
  const bush = placed(group, crown(12).scale(0.75, 0.6, 0.75), foliage(), few, flowers);
  bush.castShadow = false;
  group.add(planted(trees));
  return group;
}

// The school beside the lake, modelled on photographs taken from the street: a tall factory-like
// brick building at the back of the yard, a long low wing with a coloured band along the top, and a
// newer house of old bricks behind a screen of rusty steel. The classroom is an open box in the low
// wing. The street and the lake are at -z. Everything is in metres.
import * as THREE from "three";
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
    [8.4, 2.3, 0.12, 20, 5.2, -5.02],
    [5, 2.2, 0.12, 21, 1.9, -5.02],
    [9.6, 2.5, 0.12, 20, 5.2, 9.02],
    [9.6, 2.6, 0.12, 20, 1.8, 9.02],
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
  return group;
}

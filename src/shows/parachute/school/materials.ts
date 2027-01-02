// What the school is built of.
import * as THREE from "three";
import { canvasOf, worn, type Draw } from "../look/canvas";
import { random } from "../look/random";
import { surface } from "../look/surface";

/** A picture drawn on a small canvas, to repeat over a wall. */
export function picture(width: number, height: number, paint: (draw: Draw) => void) {
  const { canvas, draw } = canvasOf(width, height);
  paint(draw);
  return worn(canvas, { repeated: true });
}

export const bricks = (r: number, g: number, b: number) =>
  surface("brick", 1.5, { bumps: "brick-bumps", color: new THREE.Color(r, g, b) });

/** The four panes of a window: from the left, from the top, and how high. */
const PANES = [
  [6, 6, 24],
  [35, 6, 24],
  [6, 36, 54],
  [35, 36, 54],
] as const;

/** A window with a white frame and four panes, lit from inside. */
const litWindow = () =>
  new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: picture(64, 96, (draw) => {
      draw.fillStyle = "#e9e6df";
      draw.fillRect(0, 0, 64, 96);
      draw.fillStyle = "#20262e";
      for (const [x, y, h] of PANES) draw.fillRect(x, y, 23, h);
    }),
    emissiveMap: picture(64, 96, (draw) => {
      draw.fillStyle = "#000";
      draw.fillRect(0, 0, 64, 96);
      for (const [x, y, h] of PANES) {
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

export const schoolMaterials = () => ({
  steel: new THREE.MeshStandardMaterial({ color: 0x3f231d, roughness: 0.75 }),
  flatRoof: new THREE.MeshStandardMaterial({ color: 0x53565a, roughness: 0.95 }),
  /** The school's own brick, more orange than the neighbour's. */
  redBrick: bricks(2.1, 1.25, 0.95),
  deepBrick: bricks(1.35, 0.8, 0.62),
  lit: litWindow(),
  /** Large panes with thin dark frames. */
  glass: new THREE.MeshStandardMaterial({
    color: 0x9a8f86,
    emissive: 0xffc98a,
    emissiveIntensity: 0.55,
    roughness: 0.08,
    metalness: 0.3,
  }),
  white: new THREE.MeshStandardMaterial({ color: 0xe6e2da, roughness: 0.95 }),
  frame: new THREE.MeshStandardMaterial({ color: 0xd8d4cf, roughness: 0.6 }),
});

/** Bricks from an older house, so some are red, some dark and many still have old mortar on them. */
export function oldBricks() {
  const next = random(17);
  const colours = ["#a5472f", "#b8583b", "#7c3a30", "#d9c4b6", "#c98f79", "#b04e33"];
  const map = picture(128, 128, (draw) => {
    draw.fillStyle = "#b9aaa0";
    draw.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 16; y++) {
      for (let x = -1; x < 6; x++) {
        draw.fillStyle = colours[Math.floor(next() * colours.length)]!;
        draw.fillRect(x * 24 + (y % 2) * 12, y * 8, 23, 7);
      }
    }
  });
  map.repeat.set(11, 7);
  return new THREE.MeshStandardMaterial({ map, roughness: 0.95 });
}

const BAND = [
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

/** Upright fields of white, grey, red, green and pink, as wide as they happened to be. */
export function colouredBand(length: number, seed: number) {
  const next = random(seed);
  const wide = Math.round(length * 32);
  const map = picture(wide, 8, (draw) => {
    let before = -1;
    for (let x = 0; x < wide;) {
      const field = 14 + next() * 48;
      let pick = Math.floor(next() * BAND.length);
      if (pick === before) pick = (pick + 1) % BAND.length;
      before = pick;
      draw.fillStyle = BAND[pick]!;
      draw.fillRect(x, 0, field, 8);
      draw.fillStyle = "#6d6765";
      draw.fillRect(x, 0, 1, 8);
      x += field;
    }
  });
  return new THREE.MeshStandardMaterial({ map, roughness: 0.6 });
}

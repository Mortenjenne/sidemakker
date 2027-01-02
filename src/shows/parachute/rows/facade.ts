// A front or a back drawn as a picture, and the same picture with only the light in the windows.
import * as THREE from "three";
import { canvasOf, worn, type Draw } from "../look/canvas";
import { random } from "../look/random";
import { WIDE } from "./measures";

const RED = "#94422c";

/** What a wall is drawn with. Everything is in metres, from the lower left corner. */
export type Kit = {
  bar(x: number, y: number, w: number, h: number, colour?: string): void;
  /** `lit` is 0 when it is dark inside, and 1 or 2 when there is a little or a lot of light. */
  pane(x: number, y: number, w: number, h: number, lit: number): void;
};

/** A canvas where up is up, and everything is in metres. */
function sheet(wide: number, high: number) {
  const { canvas, draw } = canvasOf(512, 1024);
  draw.scale(canvas.width / wide, canvas.height / high);
  draw.translate(0, high);
  draw.scale(1, -1);
  return draw;
}

function bricks(day: Draw, wide: number, high: number) {
  const pixels = 512 / WIDE;
  const next = random(33);
  day.fillStyle = "#b99a63";
  day.fillRect(0, 0, wide, high);
  for (let y = 0; y < high; y += 0.075)
    for (let x = -0.24; x < wide; x += 0.24) {
      const shade = 0.86 + next() * 0.24;
      day.fillStyle = `rgb(${190 * shade} ${154 * shade} ${96 * shade})`;
      day.fillRect(
        x + (Math.round(y / 0.075) % 2) * 0.12,
        y,
        0.24 - 1 / pixels,
        0.075 - 0.9 / pixels,
      );
    }
}

/** The red arch above a window. */
function arch(day: Draw, x: number, y: number, w: number, h: number) {
  day.fillStyle = RED;
  day.beginPath();
  day.moveTo(x - w / 2 - 0.12, y + h - 0.02);
  day.quadraticCurveTo(x, y + h + 0.22, x + w / 2 + 0.12, y + h - 0.02);
  day.lineTo(x + w / 2 + 0.16, y + h + 0.24);
  day.quadraticCurveTo(x, y + h + 0.5, x - w / 2 - 0.16, y + h + 0.24);
  day.fill();
}

function kitOf(day: Draw, light: Draw): Kit {
  const bar: Kit["bar"] = (x, y, w, h, colour = RED) => {
    day.fillStyle = colour;
    day.fillRect(x, y, w, h);
  };
  /** A window with an arch above it, a sill, a white frame and four panes. */
  const pane: Kit["pane"] = (x, y, w, h, lit) => {
    arch(day, x, y, w, h);
    bar(x - w / 2 - 0.08, y - 0.1, w + 0.16, 0.1, "#8b8478");
    bar(x - w / 2, y, w, h + 0.07, "#ece8dd");
    for (const side of [-1, 1])
      for (const [low, tall] of [
        [0.07, h * 0.62],
        [h * 0.7, h * 0.27],
      ] as const) {
        const left = side < 0 ? x - w / 2 + 0.07 : x + 0.03;
        bar(left, y + low, w / 2 - 0.1, tall, "#1c242e");
        if (!lit) continue;
        light.fillStyle = lit > 1 ? "#ffcb78" : "#9a5b2a";
        light.fillRect(left, y + low, w / 2 - 0.1, tall);
      }
  };
  return { bar, pane };
}

export function facade(paint: (kit: Kit) => void, wide: number, high: number) {
  const [day, light] = [sheet(wide, high), sheet(wide, high)];
  light.fillStyle = "#000";
  light.fillRect(0, 0, wide, high);
  bricks(day, wide, high);
  paint(kitOf(day, light));
  return new THREE.MeshStandardMaterial({
    map: worn(day.canvas, { sharp: true }),
    emissiveMap: worn(light.canvas, { sharp: true }),
    emissive: 0xffffff,
    emissiveIntensity: 1.3,
    roughness: 0.92,
  });
}

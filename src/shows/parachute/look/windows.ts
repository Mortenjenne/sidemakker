import * as THREE from "three";
import { canvasOf, worn } from "./canvas";
import { random } from "./random";
import { surface } from "./surface";

/** The four panes of a window: from the left, from the top, and how high. */
const PANES = [
  [0, 0, 11],
  [14, 0, 11],
  [0, 14, 26],
  [14, 14, 26],
] as const;

/**
 * Rows of windows, some of them lit, as two pictures: the light from them, and what they look like
 * by day, with white frames. The same on every house, moved a little for each.
 */
function windows() {
  const [glow, panes] = [canvasOf(512, 512), canvasOf(512, 512)];
  const [light, day] = [glow.draw, panes.draw];
  light.fillStyle = "#000";
  light.fillRect(0, 0, 512, 512);
  const next = random(7);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const [left, top] = [x * 64 + 19, y * 64 + 11];
      day.fillStyle = "#e9e5dc";
      day.fillRect(left - 3, top - 3, 32, 46);
      day.fillStyle = "#cfc8bb";
      day.fillRect(left - 5, top + 42, 36, 4);
      const lit = next();
      for (const [px, py, h] of PANES) {
        day.fillStyle = "#1d2530";
        day.fillRect(left + px, top + py, 12, h);
        if (lit < 0.55) continue;
        light.fillStyle = lit > 0.82 ? "#ffcf7a" : "#a8622c";
        light.fillRect(left + px, top + py, 12, h);
      }
    }
  }
  const look = { repeated: true, sharp: true };
  return { glow: worn(glow.canvas, look), panes: worn(panes.canvas, look) };
}

/** The walls of a house in the city, with windows in them. */
export function houseWall(size: number, look: THREE.MeshStandardMaterialParameters = {}) {
  const { glow, panes } = windows();
  return surface("brick-pale", size, {
    panes,
    emissive: 0xffffff,
    emissiveMap: glow,
    emissiveIntensity: 1.3,
    ...look,
  });
}

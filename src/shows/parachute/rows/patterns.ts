import * as THREE from "three";
import { canvasOf, worn, type Draw } from "../look/canvas";
import { random } from "../look/random";

export function slatePicture() {
  const { canvas, draw } = canvasOf(256, 256);
  const next = random(19);
  draw.fillStyle = "#23272d";
  draw.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 16; y++)
    for (let x = -1; x < 12; x++) {
      const light = 50 + next() * 26;
      draw.fillStyle = `rgb(${light} ${light + 5} ${light + 14})`;
      draw.fillRect(x * 21.33 + (y % 2) * 10.6, y * 16, 20, 15);
    }
  const map = worn(canvas, { repeated: true, sharp: true });
  return new THREE.MeshStandardMaterial({ map, roughness: 0.7 });
}

/** A small picture for hedges and boards. */
function patterned(ground: string, paint: (draw: Draw, dice: () => number) => void) {
  const { canvas, draw } = canvasOf(256, 128);
  draw.fillStyle = ground;
  draw.fillRect(0, 0, 256, 128);
  paint(draw, random(29));
  return new THREE.MeshStandardMaterial({ map: worn(canvas), roughness: 1 });
}

export const hedge = () =>
  patterned("#5b6f38", (draw, dice) => {
    for (let i = 0; i < 900; i++) {
      const light = 0.55 + dice() * 0.75;
      draw.fillStyle = `rgb(${86 * light} ${108 * light} ${50 * light})`;
      draw.fillRect(dice() * 256, dice() * 128, 7, 5);
    }
  });

export const boards = () =>
  patterned("#5a534a", (draw, dice) => {
    for (let x = 0; x < 256; x += 12.8) {
      const light = 190 + dice() * 60;
      draw.fillStyle = `rgb(${light} ${light} ${light})`;
      draw.fillRect(x, 0, 11, 128);
    }
    draw.fillStyle = "#00000022";
    draw.fillRect(0, 24, 256, 10);
    draw.fillRect(0, 96, 256, 10);
  });

// The paint on the plane, drawn flat: along the plane from left to right, and once around it from bottom
// to top.
import { canvasOf, worn, type Draw } from "../look/canvas";
import { LONG, TAIL } from "./body";

/** The place on the picture for a place along the body. */
const X = (x: number) => ((x - TAIL) / LONG) * 2048;
/** The place on the picture for an angle around the body, in quarter turns from the door's side. */
const Y = (quarters: number) => 1024 - (((quarters + 4) % 4) / 4) * 1024;
/** The same angle on the plane's own left or right side. */
const onSide = (side: number, q: number) => Y(side === 1 ? q : 2 - q);

function ribs(draw: Draw) {
  draw.fillStyle = "#4b5058";
  for (let x = -12; x < 6; x += 0.5) draw.fillRect(X(x), 0, 3, 1024);
  for (let y = 0; y < 1024; y += 64) draw.fillRect(0, y, 2048, 2);
}

/** A yellow belly line that lifts into the tail, with a thin black one above it, on both sides. */
function stripes(draw: Draw) {
  const stripe = (side: number, colour: string, low: number, high: number) => {
    draw.fillStyle = colour;
    draw.beginPath();
    draw.moveTo(X(10.6), onSide(side, low));
    draw.lineTo(X(-6), onSide(side, low));
    draw.lineTo(X(-16.4), onSide(side, low + 0.5));
    draw.lineTo(X(-16.4), onSide(side, high + 0.75));
    draw.lineTo(X(-6), onSide(side, high));
    draw.lineTo(X(10.6), onSide(side, high));
    draw.fill();
  };
  for (const side of [1, -1]) {
    stripe(side, "#ffc400", -0.42, -0.14);
    stripe(side, "#17191d", -0.12, -0.085);
  }
  // Seams between the plates.
  draw.fillStyle = "rgb(20 24 30 / 14%)";
  for (let x = -15; x < 10; x += 1.3) draw.fillRect(X(x), 0, 2, 1024);
  for (const q of [0.55, 1.45, 2.6, 3.4]) draw.fillRect(0, Y(q), 2048, 2);
}

/** One window in the cabin. `light` is the picture of what shines. */
function pane(draw: Draw, light: Draw, x: number, q: number, isInside: boolean) {
  const [w, h, round] = [40, 50, 18];
  const left = X(x) - w / 2;
  const top = Y(q) - h / 2;
  draw.fillStyle = isInside ? "#d9dcdf" : "#c9ccd0";
  draw.beginPath();
  draw.roundRect(left - 6, top - 6, w + 12, h + 12, round + 5);
  draw.fill();
  draw.fillStyle = "#141a24";
  light.fillStyle = isInside ? "#ff9a5c" : "#7a4a22";
  for (const to of [draw, light]) {
    to.beginPath();
    to.roundRect(left, top, w, h, round);
    to.fill();
  }
}

const COCKPIT = [
  [
    [7, 0.16],
    [8.1, 0.2],
    [7.9, 0.52],
    [7, 0.55],
  ],
  [
    [8.2, 0.22],
    [9, 0.45],
    [8.8, 0.94],
    [8, 0.94],
    [8, 0.56],
  ],
] as const;

/** The cockpit: a window on each side and two in front. */
function cockpit(draw: Draw) {
  draw.fillStyle = "#121822";
  for (const side of [1, -1]) {
    for (const corners of COCKPIT) {
      draw.beginPath();
      for (const [x, q] of corners) draw.lineTo(X(x), onSide(side, q));
      draw.closePath();
      draw.fill();
    }
  }
}

/** What the plane looks like, and the light in its windows. */
export function painted(isInside: boolean) {
  const [day, glow] = [canvasOf(2048, 1024), canvasOf(2048, 1024)];
  const [draw, light] = [day.draw, glow.draw];
  light.fillStyle = "#000";
  light.fillRect(0, 0, 2048, 1024);
  draw.fillStyle = isInside ? "#5f656d" : "#f3f3f0";
  draw.fillRect(0, 0, 2048, 1024);
  if (isInside) ribs(draw);
  else stripes(draw);
  for (const x of [-5, -3.2, -1.4, 0.4, 2.2, 4])
    for (const q of [0.2, 1.8]) pane(draw, light, x, q, isInside);
  if (!isInside) cockpit(draw);
  return {
    map: worn(day.canvas, { sharp: true }),
    emissiveMap: worn(glow.canvas, { sharp: true }),
  };
}

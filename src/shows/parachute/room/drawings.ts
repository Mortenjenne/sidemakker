import * as THREE from "three";
import { drawn, type Draw } from "../look/canvas";
import { many, type Place } from "../look/shapes";
import type { Size } from "../movement/seats";

const CRAYONS = ["#e2473b", "#2f7fc4", "#f2b632", "#3f9b57", "#8a55b0", "#ef7fae", "#f07f2e"];

/** The colour that drawing number `kind` has for its part `n`. */
const crayon = (kind: number, n: number) => CRAYONS[(kind * 3 + n) % CRAYONS.length]!;

function line(draw: Draw, stroke: string, points: readonly (readonly [x: number, y: number])[]) {
  draw.strokeStyle = stroke;
  draw.beginPath();
  for (const [x, y] of points) draw.lineTo(x, y);
  draw.stroke();
}

function house(draw: Draw, kind: number) {
  line(draw, crayon(kind, 0), [
    [50, 220],
    [50, 140],
    [100, 92],
    [150, 140],
    [150, 220],
  ]);
  line(draw, crayon(kind, 1), [
    [88, 220],
    [88, 174],
    [114, 174],
    [114, 220],
  ]);
}

function rainbow(draw: Draw) {
  for (let i = 0; i < 5; i++) {
    draw.strokeStyle = CRAYONS[i]!;
    draw.beginPath();
    draw.arc(100, 190, 84 - i * 11, Math.PI, 0);
    draw.stroke();
  }
}

function parachute(draw: Draw, kind: number) {
  draw.fillStyle = crayon(kind, 0);
  draw.beginPath();
  draw.arc(100, 105, 60, Math.PI, 0);
  draw.fill();
  line(draw, "#2b2d33", [
    [42, 106],
    [100, 176],
    [158, 106],
  ]);
  line(draw, crayon(kind, 2), [
    [100, 176],
    [100, 206],
  ]);
}

function flowers(draw: Draw, kind: number) {
  for (const x of [58, 104, 150]) {
    line(draw, "#3f9b57", [
      [x, 220],
      [x, 150],
    ]);
    draw.fillStyle = crayon(kind, x);
    for (let i = 0; i < 6; i++) {
      draw.beginPath();
      draw.arc(x + Math.cos(i) * 16, 138 + Math.sin(i) * 16, 10, 0, 7);
      draw.fill();
    }
  }
}

const SUBJECTS = [house, rainbow, parachute, flowers];

/** Drawings by children who don't exist. Each has its own subject, and a sun. */
const drawing = (kind: number) =>
  drawn(200, 260, (draw) => {
    draw.fillStyle = "#f7f4ec";
    draw.fillRect(0, 0, 200, 260);
    draw.lineWidth = 7;
    draw.lineCap = "round";
    draw.lineJoin = "round";
    line(draw, "#3f9b57", [
      [14, 226],
      [60, 218],
      [120, 228],
      [186, 219],
    ]);
    SUBJECTS[kind % 4]!(draw, kind);
    draw.fillStyle = "#f2b632";
    draw.beginPath();
    draw.arc(162, 40, 20, 0, 7);
    draw.fill();
  });

/** The string hangs a little between its nails. */
const hang = (n: number) => 2.5 - Math.sin((n % 1) * Math.PI) * 0.13;

/** As many flags as there is space for along a wall. */
const flags = (long: number) => Array.from({ length: Math.floor((long - 0.3) / 0.24) + 1 });

export function onTheWalls(group: THREE.Group, { width, depth }: Size) {
  const x = width / 2 - 0.022;
  const inRow = Math.min(8, Math.floor((depth - 1.6) / 0.78));
  for (let i = 0; i < inRow * 2; i++) {
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.33, 0.43), drawing(i));
    paper.position.set(
      x,
      2.02 - Math.floor(i / inRow) * 0.5 + ((i * 7) % 3) * 0.015,
      -depth / 2 + 1.1 + (i % inRow) * 0.78,
    );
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
  const back = flags(width).map((_, i): Place => [
    -width / 2 + 0.15 + i * 0.24,
    hang(i / 11),
    -depth / 2 + 0.03,
  ]);
  const side = flags(depth).map((_, i): Place => [
    x,
    hang(i / 11),
    -depth / 2 + 0.15 + i * 0.24,
    Math.PI / 2,
  ]);
  many(group, new THREE.ShapeGeometry(flag), cloth, [...back, ...side], CRAYONS);
}

import * as THREE from "three";
import { drawn, type Draw } from "../look/canvas";
import { box, many, oak, steel, type Place } from "../look/shapes";
import type { Size } from "../movement/seats";

function words(draw: Draw) {
  draw.strokeStyle = "rgb(255 255 255 / 88%)";
  draw.fillStyle = "rgb(255 255 255 / 90%)";
  draw.lineWidth = 5;
  draw.lineCap = "round";
  draw.font = "600 118px 'Segoe Print', 'Bradley Hand', 'Comic Sans MS', cursive";
  draw.fillText("Nye pladser!", 90, 200);
  draw.font = "400 54px 'Segoe Print', 'Bradley Hand', 'Comic Sans MS', cursive";
  draw.fillText("Hvem er din sidemakker?", 96, 310);
  draw.strokeStyle = "rgb(255 214 74 / 85%)";
  draw.beginPath();
  draw.moveTo(94, 232);
  draw.quadraticCurveTo(460, 256, 800, 226);
  draw.stroke();
}

/** A parachute, as a child would draw it. */
function parachute(draw: Draw) {
  draw.strokeStyle = "rgb(255 255 255 / 88%)";
  draw.beginPath();
  draw.arc(1230, 205, 150, Math.PI, 0);
  for (let i = 0; i < 4; i++) draw.arc(1342.5 - i * 75, 205, 37.5, 0, Math.PI, true);
  for (const x of [1080, 1155, 1230, 1305, 1380]) {
    draw.moveTo(x, 205);
    draw.lineTo(1230, 380);
  }
  draw.moveTo(1252, 402);
  draw.arc(1230, 402, 22, 0, 7);
  draw.moveTo(1230, 424);
  draw.lineTo(1230, 470);
  draw.moveTo(1195, 420);
  draw.lineTo(1230, 440);
  draw.lineTo(1265, 420);
  draw.stroke();
}

function chalk(draw: Draw) {
  draw.fillStyle = "#23473c";
  draw.fillRect(0, 0, 1536, 512);
  // Old chalk that was never quite wiped off.
  for (let i = 0; i < 60; i++) {
    draw.fillStyle = `rgb(255 255 255 / ${0.006 + (i % 5) * 0.003})`;
    draw.beginPath();
    draw.ellipse((i * 271) % 1536, (i * 97) % 512, 190, 34, (i % 7) * 0.2 - 0.6, 0, 7);
    draw.fill();
  }
  words(draw);
  parachute(draw);
}

function clockFace(draw: Draw) {
  draw.fillStyle = "#f4f2ec";
  draw.fillRect(0, 0, 256, 256);
  draw.translate(128, 128);
  draw.fillStyle = "#17191d";
  for (let i = 0; i < 12; i++) {
    draw.fillRect(-4, -112, 8, i % 3 ? 16 : 28);
    draw.rotate(Math.PI / 6);
  }
  draw.rotate(4.3);
  draw.fillRect(-6, -62, 12, 74);
  draw.rotate(2.6);
  draw.fillRect(-4, -96, 8, 110);
}

/** A green board with chalk on it, a wooden frame, a tray, and a clock above. */
export function board(group: THREE.Group, { width, depth }: Size) {
  /** Right in front of the wall. */
  const z = -depth / 2 + 0.03;
  const written = drawn(1536, 512, chalk);
  const frame = oak(0xe9c79a);
  box(group, written, [3.6, 1.2, 0.03], [0, 1.62, z]);
  for (const y of [1, 2.24]) box(group, frame, [3.72, 0.05, 0.05], [0, y, z]);
  for (const x of [-1.84, 1.84]) box(group, frame, [0.05, 1.29, 0.05], [x, 1.62, z]);
  box(group, frame, [3.6, 0.02, 0.1], [0, 0.98, z + 0.05]);
  const sticks = new THREE.CylinderGeometry(0.007, 0.007, 0.07, 6).rotateZ(Math.PI / 2);
  const places = [-1.2, -1.05, -0.4, 0.6, 1.3].map((x): Place => [x, 1, z + 0.06]);
  many(
    group,
    sticks,
    new THREE.MeshStandardMaterial({ roughness: 0.9 }),
    places,
    [0xffffff, 0xffe27a, 0xff9d9d],
  );

  if (width < 6.4) return;
  const clock = drawn(256, 256, clockFace);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.17, 32), clock);
  face.position.set(-2.9, 2.1, z + 0.03);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.016, 8, 36), steel());
  rim.position.copy(face.position);
  group.add(face, rim);
}

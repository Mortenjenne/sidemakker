import * as THREE from "three";
import { canvasOf, worn } from "../look/canvas";
import { random } from "../look/random";

/** One cloud of many small puffs, more of them low and in the middle, and lit from above. */
function cloudPicture(next: () => number) {
  const { canvas, draw } = canvasOf(256, 256);
  for (let i = 0; i < 520; i++) {
    const out = next() * 2 - 1;
    const x = 128 + out * 96;
    const humps = 0.55 + 0.3 * Math.sin(out * 5 + 0.6) + 0.22 * Math.sin(out * 11 + 2);
    const top = 62 * Math.sqrt(1 - out * out) * humps;
    const y = 158 - next() * top * 1.5;
    const size = 6 + next() * 17 * (1 - Math.abs(out) * 0.7);
    const light = Math.round(150 + 105 * Math.min(1, (165 - y) / 70));
    const soft = draw.createRadialGradient(x, y - size * 0.2, 0, x, y, size);
    soft.addColorStop(0, `rgb(${light} ${light - 14} ${light - 6} / 26%)`);
    soft.addColorStop(1, `rgb(${light} ${light - 14} ${light - 6} / 0%)`);
    draw.fillStyle = soft;
    draw.fillRect(0, 0, 256, 256);
  }
  return worn(canvas);
}

/** Soft clouds that the jumpers fall through. They always turn towards the camera. */
export function clouds(count: number) {
  const next = random(11);
  const material = new THREE.SpriteMaterial({
    map: cloudPicture(next),
    color: 0xffcdb0,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    fog: false,
  });
  const group = new THREE.Group();
  for (let i = 0; i < count; i++) {
    const cloud = new THREE.Sprite(material);
    const far = 90 + next() * 420;
    const round = next() * Math.PI * 2;
    cloud.position.set(Math.cos(round) * far, 210 + next() * 190, Math.sin(round) * far);
    const size = 90 + next() * 150;
    cloud.scale.set(next() < 0.5 ? size : -size, size * 0.8, 1);
    group.add(cloud);
  }
  return group;
}

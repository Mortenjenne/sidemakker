import * as THREE from "three";
import { canvasOf } from "../look/canvas";

/** How high and how far to the side each beam is, and how much it slopes. */
const BEAMS = [
  [2.5, -0.9, -0.16],
  [2.1, 0.1, -0.12],
  [2.6, 0.8, -0.2],
  [1.5, 0.5, -0.07],
] as const;

/** A beam that is strongest where the light comes in, and soft at its edges. */
function beamPicture() {
  const { canvas, draw } = canvasOf(256, 64);
  const fade = draw.createLinearGradient(0, 0, 256, 0);
  fade.addColorStop(0, "rgb(255 180 110 / 55%)");
  fade.addColorStop(1, "rgb(255 180 110 / 0%)");
  draw.fillStyle = fade;
  draw.fillRect(0, 0, 256, 64);
  draw.globalCompositeOperation = "destination-in";
  const edge = draw.createLinearGradient(0, 0, 0, 64);
  edge.addColorStop(0, "transparent");
  edge.addColorStop(0.5, "#000");
  edge.addColorStop(1, "transparent");
  draw.fillStyle = edge;
  draw.fillRect(0, 0, 256, 64);
  // It is added to the light that is there, so its colours are used as they are.
  return new THREE.CanvasTexture(canvas);
}

/** The evening that comes in when the ramp goes down: warm light, and dust that shows its way. */
export function daylightIn(plane: THREE.Group) {
  const sun = new THREE.SpotLight(0xffa65c, 0, 34, 0.62, 0.7, 0.9);
  sun.position.set(-15, 2.6, 0.6);
  sun.target.position.set(0, 1.1, 0);
  const soft = new THREE.PointLight(0xff9a62, 0, 16, 1.2);
  soft.position.set(-7.4, 2.2, 0);
  const dust = new THREE.MeshBasicMaterial({
    map: beamPicture(),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  for (const [y, z, tilt] of BEAMS) {
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.3), dust);
    beam.position.set(-1.8, y, z);
    beam.rotation.z = tilt;
    plane.add(beam);
  }
  plane.add(sun, sun.target, soft);
  return (open: number) => {
    sun.intensity = 26 * open;
    soft.intensity = 3.5 * open;
    dust.opacity = 0.2 * open;
  };
}

// What the sky, the city and the lakes share.
import * as THREE from "three";

export const SUN = new THREE.Vector3(-0.72, 0.2, -0.66).normalize();
export const HAZE = 0xd98b62;
/** How far the ground lies below the classroom's floor. */
export const GROUND = -4.5;

/** The colour of the sky in a direction, for the sky itself and for the water that mirrors it. */
export const SKY_COLOUR = `
  vec3 skyColour(vec3 dir, vec3 sun) {
    float up = clamp(dir.y, -0.15, 1.0);
    vec3 low = vec3(0.93, 0.42, 0.22);
    vec3 middle = vec3(0.52, 0.30, 0.48);
    vec3 high = vec3(0.055, 0.085, 0.24);
    vec3 colour = mix(low, middle, smoothstep(-0.02, 0.2, up));
    colour = mix(colour, high, smoothstep(0.12, 0.62, up));
    float towards = max(dot(dir, sun), 0.0);
    colour += vec3(1.0, 0.62, 0.24) * (pow(towards, 6.0) * 0.45 + pow(towards, 60.0) * 0.6);
    colour += vec3(1.0, 0.86, 0.6) * smoothstep(0.9992, 0.9997, towards) * 2.0;
    return colour;
  }`;

export function random(seed) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

/** Rows of lit and dark windows. The same picture on every house, moved a little for each. */
export function windows() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const draw = canvas.getContext("2d");
  const next = random(7);
  draw.fillStyle = "#000";
  draw.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const lit = next();
      if (lit < 0.52) continue;
      draw.fillStyle = lit > 0.8 ? "#ffcf7a" : "#a8622c";
      draw.fillRect(x * 16 + 4, y * 16 + 4, 8, 8);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

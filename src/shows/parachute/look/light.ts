// The evening that everything is seen in.
import * as THREE from "three";

export const SUN = new THREE.Vector3(-0.72, 0.2, -0.66).normalize();
/** The colour of the sky right above the horizon, so that the city fades into it. */
export const HAZE = new THREE.Color(1.02, 0.24, 0.075);
/** How far the ground lies below the classroom's floor, which is at the top of the tall building. */
export const GROUND = -16.6;

/** The colour of the sky in a direction, for the sky itself and for the water that mirrors it. */
export const SKY_COLOUR = `
  // Real light, before the picture is made. It is shown the same way with and without the glow.
  vec3 skyColour(vec3 dir, vec3 sun) {
    float up = clamp(dir.y, -0.15, 1.0);
    vec3 low = vec3(0.93, 0.42, 0.22);
    vec3 middle = vec3(0.52, 0.30, 0.48);
    vec3 high = vec3(0.055, 0.085, 0.24);
    vec3 colour = mix(low, middle, smoothstep(-0.02, 0.2, up));
    colour = mix(colour, high, smoothstep(0.12, 0.62, up));
    float towards = max(dot(dir, sun), 0.0);
    colour += vec3(1.0, 0.62, 0.24) * (pow(towards, 7.0) * 0.3 + pow(towards, 90.0) * 0.4);
    colour += vec3(1.0, 0.86, 0.6) * smoothstep(0.9992, 0.9997, towards) * 1.1;
    return pow(colour, vec3(2.2)) * 1.55;
  }`;

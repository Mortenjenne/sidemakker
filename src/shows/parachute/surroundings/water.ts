import * as THREE from "three";
import { HAZE, SKY_COLOUR, SUN } from "../look/light";

const VERTEX = `
      varying vec3 place;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        place = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`;

const FRAGMENT = `
      varying vec3 place;
      uniform vec3 sun;
      uniform vec3 haze;
      uniform float time;
      ${SKY_COLOUR}
      float dice(vec2 p) {
        p = fract(p * vec2(0.1031, 0.1137));
        p += dot(p, p.yx + 33.33);
        return fract((p.x + p.y) * p.x * 7.13);
      }
      float bumps(vec2 p) {
        vec2 cell = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(dice(cell), dice(cell + vec2(1, 0)), f.x),
          mix(dice(cell + vec2(0, 1)), dice(cell + vec2(1, 1)), f.x), f.y);
      }
      /** Which way uneven water leans here. */
      vec2 slope(vec2 p) {
        float here = bumps(p);
        return (vec2(bumps(p + vec2(0.35, 0)), bumps(p + vec2(0, 0.35))) - here) * 3.0;
      }
      void main() {
        vec3 way = place - cameraPosition;
        float far = length(way);
        way /= far;
        vec2 p = place.xz;
        // Small waves close by. From high up only the wind's larger patches can be seen.
        float near = 1.0 / (1.0 + far * 0.03);
        vec2 drift = vec2(time * 0.5, time * 0.32);
        vec2 wave = (slope(p * 0.8 + drift) + slope(p.yx * 1.7 - drift * 1.6) * 0.6) * near * 2.6
          + slope(p * 0.045 + drift * 0.05) * 0.5
          + slope(p * 0.17 - drift * 0.2) * 0.55 * (0.25 + near);
        vec3 up = normalize(vec3(wave.x * 0.055, 1.0, wave.y * 0.055));
        vec3 mirrored = reflect(way, up);
        mirrored.y = abs(mirrored.y);
        float glance = 0.45 + 0.55 * pow(1.0 - max(dot(-way, up), 0.0), 3.0);
        vec3 deep = vec3(0.015, 0.05, 0.075);
        // Seen from above water mirrors the dark top of the sky. A little of the sunset looks better.
        mirrored.y *= 0.4;
        vec3 colour = mix(deep, skyColour(normalize(mirrored), sun), glance);
        colour = mix(colour, haze, smoothstep(300.0, 850.0, far));
        gl_FragColor = vec4(colour, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`;

/** Mirrors the same sky as the dome, broken by small waves. */
export function water(time: { value: number }) {
  return new THREE.ShaderMaterial({
    uniforms: { sun: { value: SUN }, time, haze: { value: new THREE.Color(HAZE) } },
    // The water lies just above the ground, and far away the two are too close to tell apart.
    polygonOffset: true,
    polygonOffsetFactor: -6,
    polygonOffsetUnits: -6,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
  });
}

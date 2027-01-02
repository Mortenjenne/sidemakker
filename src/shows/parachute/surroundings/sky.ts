import * as THREE from "three";
import { HAZE, SKY_COLOUR, SUN } from "../look/light";

const VERTEX = `
      varying vec3 way;
      void main() {
        way = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`;

const FRAGMENT = `
      varying vec3 way;
      uniform vec3 sun;
      uniform vec3 haze;
      ${SKY_COLOUR}
      void main() {
        // A little noise, so the big screen shows no stripes.
        float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
        // The city disappears into the same haze as the lowest part of the sky.
        vec3 dir = normalize(way);
        vec3 colour = mix(haze, skyColour(dir, sun), smoothstep(-0.05, 0.14, dir.y));
        gl_FragColor = vec4(colour * (1.0 + (grain - 0.5) * 0.03), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`;

/** The sky at sunset, all the way around. */
export function skyDome() {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { sun: { value: SUN }, haze: { value: HAZE } },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(4800, 32, 24), material);
  dome.frustumCulled = false;
  return dome;
}

// The flight suit, painted on the body by the graphics card.
import * as THREE from "three";

/** Hands the cloth's own places on from the model, so that the paint follows the body. */
const VERTEX = {
  "#include <common>": `#include <common>
        attribute float _kind;
        varying vec3 rest;
        varying vec3 restNormal;
        varying float kind;`,
  "#include <begin_vertex>": `#include <begin_vertex>
        rest = position;
        restNormal = normal;
        kind = _kind;`,
};

const FRAGMENT = {
  "#include <common>": `#include <common>
        uniform vec3 own;
        varying vec3 rest;
        varying vec3 restNormal;
        varying float kind;
        float line(float at, float wide) { return 1.0 - smoothstep(wide, wide + 0.004, abs(at)); }
        // Folds in the cloth, deepest where a body bends.
        float folds(vec3 p) {
          float knee = exp(-pow((p.y + 0.42) * 7.0, 2.0));
          float waist = exp(-pow((p.y - 0.02) * 8.0, 2.0));
          float elbow = exp(-pow((abs(p.x) - 0.35) * 9.0, 2.0)) * step(0.1, p.y);
          float deep = 0.25 + knee + waist + elbow;
          float a = sin(p.y * 58.0 + sin(p.x * 21.0) * 2.0 + sin(p.z * 17.0) * 1.6);
          float b = sin(p.y * 31.0 - p.x * 44.0 + sin(p.z * 26.0) * 1.3);
          return (a * 0.6 + b * 0.4) * deep * 0.0022;
        }`,
  "#include <color_fragment>": `#include <color_fragment>
        float x = abs(rest.x);
        float isBody = 1.0 - step(0.19, x) * step(0.08, rest.y);
        float yoke = smoothstep(0.0, 0.006, rest.y - 0.36 + x * 0.35);
        float side = smoothstep(0.86, 0.9, abs(restNormal.x)) * step(rest.y, 0.34);
        float sleeve = (1.0 - isBody) * smoothstep(0.62, 0.68, restNormal.y);
        vec3 cloth = mix(vec3(0.80, 0.82, 0.85), own, clamp(max(yoke * isBody, max(side * isBody, sleeve)), 0.0, 1.0));
        float strap = isBody * step(0.0, rest.y) * step(rest.y, 0.53) * line(x - 0.088, 0.019);
        strap = max(strap, isBody * line(rest.y - 0.05, 0.02));
        strap = max(strap, line(rest.y + 0.13 - x * 0.25, 0.019) * step(rest.y, 0.0));
        strap = max(strap, isBody * step(0.0, rest.z) * line(rest.y - 0.3, 0.014) * step(x, 0.09));
        cloth = mix(cloth, vec3(0.035, 0.037, 0.042), strap);
        cloth *= 1.0 - 0.75 * isBody * step(0.0, rest.z) * line(rest.x, 0.0025) * step(-0.1, rest.y);
        float pad = step(0.0, rest.z) * smoothstep(0.075, 0.068, length((rest - vec3(sign(rest.x) * 0.152, -0.43, 0.09)) * vec3(1.0, 0.8, 0.4)));
        float boot = smoothstep(-0.735, -0.745, rest.y);
        float dark = max(max(boot, step(0.5, kind)), pad);
        cloth = mix(cloth, vec3(0.03, 0.032, 0.036), dark);
        diffuseColor.rgb = cloth;`,
  "#include <normal_fragment_maps>": `#include <normal_fragment_maps>
        float fold = folds(rest) * (1.0 - dark);
        vec3 across = dFdx(-vViewPosition);
        vec3 along = dFdy(-vViewPosition);
        vec3 r1 = cross(along, normal);
        vec3 r2 = cross(normal, across);
        float turned = dot(across, r1);
        vec3 bent = abs(turned) * normal - sign(turned) * (dFdx(fold) * r1 + dFdy(fold) * r2);
        // Seen exactly from the side there is no way to tell which way a surface faces. One such
        // point would spread over the whole picture through the glow.
        if (dot(bent, bent) > 1e-22) normal = normalize(bent);
        if (!(dot(normal, normal) > 0.5)) normal = vec3(0.0, 0.0, 1.0);`,
};

const withChanges = (shader: string, changes: Record<string, string>) =>
  Object.entries(changes).reduce((all, [from, to]) => all.replace(from, to), shader);

/** The suit: light cloth with folds, and yoke, sleeves and stripes in the jumper's own colour. */
export function suitOf(own: THREE.Color) {
  const material = new THREE.MeshStandardMaterial({ roughness: 0.78 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms["own"] = { value: own };
    shader.vertexShader = withChanges(shader.vertexShader, VERTEX);
    shader.fragmentShader = withChanges(shader.fragmentShader, FRAGMENT);
  };
  // One program for all of them. Only the colour differs.
  material.customProgramCacheKey = () => "suit";
  return material;
}

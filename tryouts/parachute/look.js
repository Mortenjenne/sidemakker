// What the sky, the houses and the lakes share.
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

const loader = new THREE.TextureLoader();
const pictures = new Map();

/** One of the pictures in the assets folder, repeated in both directions. */
function picture(name, isColour) {
  if (!pictures.has(name)) {
    const texture = loader.load(`assets/${name}.jpg`);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 8;
    if (isColour) texture.colorSpace = THREE.SRGBColorSpace;
    pictures.set(name, texture);
  }
  return pictures.get(name);
}

/** Resolves when every picture asked for so far is here. */
export const picturesAreHere = () =>
  Promise.all(
    [...pictures.values()].map(async (texture) => {
      while (!texture.image) await new Promise((resolve) => setTimeout(resolve, 20));
    }),
  );

/**
 * A surface with a picture that is as large on a small house as on a big one: `size` metres wide.
 * It is laid on from the side a wall faces, whatever shape it is.
 */
export function surface(name, size, { bumps, panes, ...look } = {}) {
  const material = new THREE.MeshStandardMaterial({
    map: picture(name, true),
    normalMap: bumps ? picture(bumps, false) : null,
    roughness: 0.95,
    ...look,
  });
  material.onBeforeCompile = (shader) => {
    if (panes) {
      shader.uniforms.panes = { value: panes };
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform sampler2D panes;")
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          vec4 pane = texture2D(panes, vEmissiveMapUv);
          diffuseColor.rgb = mix(diffuseColor.rgb, pane.rgb, pane.a);`,
        );
    }
    shader.vertexShader = shader.vertexShader.replace(
      "#include <uv_vertex>",
      `#include <uv_vertex>
      mat4 whole = modelMatrix;
      #ifdef USE_INSTANCING
        whole = modelMatrix * instanceMatrix;
      #endif
      vec3 metres = (whole * vec4(position, 1.0)).xyz / ${size.toFixed(2)};
      vec3 faces = abs(normalize(mat3(whole) * (normal / max(vec3(1e-4), vec3(
        dot(whole[0].xyz, whole[0].xyz), dot(whole[1].xyz, whole[1].xyz), dot(whole[2].xyz, whole[2].xyz))))));
      vec2 laid = faces.y > 0.5 ? metres.zx : (faces.x > faces.z ? metres.zy : metres.xy);
      vMapUv = laid;
      #ifdef USE_NORMALMAP
        vNormalMapUv = laid;
      #endif`,
    );
  };
  material.customProgramCacheKey = () => `surface-${size}-${Boolean(panes)}`;
  return material;
}

export function random(seed) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

/**
 * Rows of windows, some of them lit, as two pictures: the light from them, and what they look like
 * by day, with white frames. The same on every house, moved a little for each.
 */
export function windows() {
  const sheets = ["#000", null].map((ground) => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const draw = canvas.getContext("2d");
    if (ground) {
      draw.fillStyle = ground;
      draw.fillRect(0, 0, 512, 512);
    }
    return { canvas, draw };
  });
  const [light, day] = sheets.map(({ draw }) => draw);
  const next = random(7);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const [left, top] = [x * 64 + 19, y * 64 + 11];
      day.fillStyle = "#e9e5dc";
      day.fillRect(left - 3, top - 3, 32, 46);
      day.fillStyle = "#cfc8bb";
      day.fillRect(left - 5, top + 42, 36, 4);
      const lit = next();
      for (const [px, py, h] of [
        [0, 0, 11],
        [14, 0, 11],
        [0, 14, 26],
        [14, 14, 26],
      ]) {
        day.fillStyle = "#1d2530";
        day.fillRect(left + px, top + py, 12, h);
        if (lit < 0.55) continue;
        light.fillStyle = lit > 0.82 ? "#ffcf7a" : "#a8622c";
        light.fillRect(left + px, top + py, 12, h);
      }
    }
  }
  const [glow, panes] = sheets.map(({ canvas }) => {
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  });
  return { glow, panes };
}

/** The walls of a house in the city, with windows in them. */
export function houseWall(size, look = {}) {
  const { glow, panes } = windows();
  return surface("brick-pale", size, {
    panes,
    emissive: 0xffffff,
    emissiveMap: glow,
    emissiveIntensity: 1.3,
    ...look,
  });
}

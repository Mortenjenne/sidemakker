// Brick, tiles, wood and stone: surfaces with a photograph on them.
import * as THREE from "three";
import { filesAt } from "../files";

type Picture = { texture: THREE.Texture; here: Promise<void> };
const loader = new THREE.TextureLoader();
const pictures = new Map<string, Picture>();

function fetched(name: string, isColour: boolean): Picture {
  const { promise: here, resolve, reject } = Promise.withResolvers<void>();
  // Whoever waits for the pictures is told. Until then nobody is, and that is no mistake.
  here.catch(() => pictures.delete(name));
  const texture = loader.load(`${filesAt}/${name}.jpg`, () => resolve(), undefined, reject);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  if (isColour) texture.colorSpace = THREE.SRGBColorSpace;
  return { texture, here };
}

/** One of the photographs, repeated in both directions. Each is fetched once. */
function picture(name: string, isColour: boolean) {
  const known = pictures.get(name) ?? fetched(name, isColour);
  pictures.set(name, known);
  return known.texture;
}

/** Resolves when every picture asked for so far is here. */
export const picturesAreHere = () => Promise.all([...pictures.values()].map(({ here }) => here));

/** Where on the picture a point is: in metres, as seen from the side that the wall faces. */
const laidFrom = (size: number) => `#include <uv_vertex>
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
      #endif`;

/** Windows on top of the picture. */
const withPanes = (fragmentShader: string) =>
  fragmentShader
    .replace("#include <common>", "#include <common>\nuniform sampler2D panes;")
    .replace(
      "#include <color_fragment>",
      `#include <color_fragment>
      vec4 pane = texture2D(panes, vEmissiveMapUv);
      diffuseColor.rgb = mix(diffuseColor.rgb, pane.rgb, pane.a);`,
    );

type Look = THREE.MeshStandardMaterialParameters & {
  /** The picture that says how uneven it is. */
  bumps?: string;
  panes?: THREE.Texture;
};

/**
 * A surface with a picture that is as large on a small house as on a big one: `size` metres wide.
 * It is laid on from the side a wall faces, whatever shape it is.
 */
export function surface(name: string, size: number, { bumps, panes, ...look }: Look = {}) {
  const material = new THREE.MeshStandardMaterial({
    map: picture(name, true),
    normalMap: bumps ? picture(bumps, false) : null,
    roughness: 0.95,
    ...look,
  });
  material.onBeforeCompile = (shader) => {
    if (panes) {
      shader.uniforms["panes"] = { value: panes };
      shader.fragmentShader = withPanes(shader.fragmentShader);
    }
    shader.vertexShader = shader.vertexShader.replace("#include <uv_vertex>", laidFrom(size));
  };
  material.customProgramCacheKey = () => `surface-${size}-${Boolean(panes)}`;
  return material;
}

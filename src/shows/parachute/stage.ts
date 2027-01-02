// The picture on the screen: as large as its place, and gone without a trace when it is closed.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import type { Detail } from "./detail";

function glowing(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.32, 0.55, 1));
  composer.addPass(new OutputPass());
  return composer;
}

function rendererOn(canvas: HTMLCanvasElement, { smooth, shadows }: Detail) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: smooth,
    powerPreference: "high-performance",
  });
  renderer.info.autoReset = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = shadows > 0;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  return renderer;
}

/** From further away than this, in metres, nobody sees a shadow move. */
const SHADOWS_MOVE = 150;

/** Gives back the memory of everything in it. */
function empty(scene: THREE.Scene) {
  scene.traverse((node) => {
    const { geometry, material } = node as Partial<THREE.Mesh>;
    geometry?.dispose();
    for (const one of [material].flat()) {
      if (!one) continue;
      // The photographs are used again by the next film, but not by this graphics memory.
      for (const value of Object.values(one)) if (value instanceof THREE.Texture) value.dispose();
      one.dispose();
    }
    if (node instanceof THREE.InstancedMesh) node.dispose();
    if (node instanceof THREE.SkinnedMesh) node.skeleton.dispose();
  });
  scene.environment?.dispose();
}

/** `redraw` is called when the place has got another size, because that wipes the picture. */
export function openStage(place: HTMLElement, detail: Detail, redraw: () => void) {
  const canvas = document.createElement("canvas");
  // First this, because it fails on a computer without a graphics card.
  const renderer = rendererOn(canvas, detail);
  place.append(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 6000);
  const composer = detail.glow ? glowing(renderer, scene, camera) : null;

  const fit = () => {
    const [width, height] = [place.clientWidth, place.clientHeight];
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2) * detail.ratio);
    renderer.setSize(width, height, false);
    composer?.setPixelRatio(renderer.getPixelRatio());
    composer?.setSize(width, height);
    camera.aspect = width / height;
  };
  fit();
  const resized = () => {
    fit();
    redraw();
  };
  addEventListener("resize", resized);

  return {
    renderer,
    scene,
    camera,
    /** Makes everything ready for the graphics card, many things at a time. */
    async warmUp() {
      renderer.setRenderTarget(composer?.readBuffer ?? null);
      const ready = renderer.compileAsync(scene, camera);
      renderer.setRenderTarget(null);
      await ready;
    },
    draw() {
      renderer.info.reset();
      // The shadows are as much work as the picture, so they stand still while the class is high up.
      if (camera.position.length() < SHADOWS_MOVE) renderer.shadowMap.needsUpdate = true;
      if (composer) composer.render();
      else renderer.render(scene, camera);
    },
    close() {
      removeEventListener("resize", resized);
      empty(scene);
      composer?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}

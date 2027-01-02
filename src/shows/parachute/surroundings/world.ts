// The sky at sunset, the light, and under it the school with the city around it.
import * as THREE from "three";
import { buildArea } from "../city/area";
import type { AreaMap } from "../city/map";
import type { Detail } from "../detail";
import { GROUND, HAZE, SUN } from "../look/light";
import { surface } from "../look/surface";
import type { Size } from "../movement/seats";
import { schoolMaterials } from "../school/materials";
import { buildSchool } from "../school/school";
import { clouds } from "./clouds";
import { skyDome } from "./sky";

/** Under everything, and as far as you can see: paving that fades into the evening. */
function ground() {
  const plane = new THREE.Mesh(
    new THREE.CircleGeometry(4500, 48),
    surface("pavement", 6, { color: 0xa39a90 }),
  );
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = GROUND;
  plane.receiveShadow = true;
  return plane;
}

/** The low sun, with shadows if the computer is fast enough for them. */
function sunlight({ shadows }: Detail) {
  const sun = new THREE.DirectionalLight(0xffb676, 3.1);
  sun.position.copy(SUN).multiplyScalar(90).setY(40);
  if (shadows > 0) {
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(shadows);
    Object.assign(sun.shadow.camera, {
      left: -46,
      right: 46,
      top: 46,
      bottom: -46,
      near: 5,
      far: 200,
    });
    sun.shadow.bias = -0.0008;
    sun.shadow.normalBias = 0.16;
  }
  return sun;
}

export function buildWorld(
  scene: THREE.Scene,
  map: AreaMap,
  detail: Detail,
  size: Size,
  renderer: THREE.WebGLRenderer,
) {
  // The map ends at `reach`, so the air is thick enough to hide everything before that.
  scene.fog = new THREE.Fog(HAZE, detail.reach * 0.42, detail.reach * 1.02);
  const dome = skyDome();
  // What shiny and matt things alike get their light from: the same evening sky.
  const maker = new THREE.PMREMGenerator(renderer);
  const around = new THREE.Scene();
  around.add(dome);
  scene.environment = maker.fromScene(around, 0, 1, 6000).texture;
  scene.environmentIntensity = 0.75;
  maker.dispose();
  // What is made first is drawn first. Where the school touches the street, the school must win.
  const materials = schoolMaterials();
  const { group: area, time } = buildArea(map, detail);
  // The wall with the board is towards the street, however deep the classroom is.
  const outside = new THREE.Group().add(ground(), area, buildSchool(materials, size));
  outside.position.z = 4 - size.depth / 2;
  scene.add(dome, outside, clouds(detail.clouds));
  const sky = new THREE.HemisphereLight(0xb9b4e8, 0x6a4a3c, 0.9);
  scene.add(sky);
  const sun = sunlight(detail);
  scene.add(sun);
  // A soft light from where we look, so a jumper is never only a shadow against the sky.
  const fill = new THREE.DirectionalLight(0xffe3d0, 1.15);
  scene.add(fill, fill.target);
  /** Inside the plane there is only the light that the plane has: 1 is inside and 0 is outside. */
  const mood = (inside: number) => {
    const out = 1 - inside;
    sun.intensity = 3.1 * out;
    sky.intensity = 0.1 + 0.8 * out;
    fill.intensity = 0.1 + 1.05 * out;
    scene.environmentIntensity = 0.1 + 0.65 * out;
  };
  return { dome, fill, time, mood };
}

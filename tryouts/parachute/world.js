// The sky at sunset, the light, and under it the school with the city around it.
import * as THREE from "three";
import { buildArea } from "./area.js";
import { GROUND, HAZE, SKY_COLOUR, SUN, random, surface } from "./look.js";
import { buildSchool } from "./school.js";

function skyDome() {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { sun: { value: SUN }, haze: { value: HAZE } },
    vertexShader: `
      varying vec3 way;
      void main() {
        way = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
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
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(4800, 32, 24), material);
  dome.frustumCulled = false;
  return dome;
}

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

/** Soft clouds that the jumpers fall through. They always turn towards the camera. */
function clouds(count) {
  const next = random(11);
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const draw = canvas.getContext("2d");
  // Many small puffs, more of them low and in the middle, and lit from above.
  for (let i = 0; i < 520; i++) {
    const out = next() * 2 - 1;
    const x = 128 + out * 96;
    const humps = 0.55 + 0.3 * Math.sin(out * 5 + 0.6) + 0.22 * Math.sin(out * 11 + 2);
    const top = 62 * Math.sqrt(1 - out * out) * humps;
    const y = 158 - next() * top * 1.5;
    const size = 6 + next() * 17 * (1 - Math.abs(out) * 0.7);
    const light = Math.round(150 + 105 * Math.min(1, (165 - y) / 70));
    const soft = draw.createRadialGradient(x, y - size * 0.2, 0, x, y, size);
    soft.addColorStop(0, `rgb(${light} ${light - 14} ${light - 6} / 26%)`);
    soft.addColorStop(1, `rgb(${light} ${light - 14} ${light - 6} / 0%)`);
    draw.fillStyle = soft;
    draw.fillRect(0, 0, 256, 256);
  }
  const picture = new THREE.CanvasTexture(canvas);
  picture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({
    map: picture,
    color: 0xffcdb0,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    fog: false,
  });
  const group = new THREE.Group();
  for (let i = 0; i < count; i++) {
    const cloud = new THREE.Sprite(material);
    const far = 90 + next() * 420;
    const round = next() * Math.PI * 2;
    cloud.position.set(Math.cos(round) * far, 210 + next() * 190, Math.sin(round) * far);
    const size = 90 + next() * 150;
    cloud.scale.set(next() < 0.5 ? size : -size, size * 0.8, 1);
    group.add(cloud);
  }
  return group;
}

export function buildWorld(scene, detail, renderer) {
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
  const { group: area, time } = buildArea(detail);
  scene.add(dome, ground(), area, buildSchool(), clouds(detail.clouds));
  const sky = new THREE.HemisphereLight(0xb9b4e8, 0x6a4a3c, 0.9);
  scene.add(sky);

  const sun = new THREE.DirectionalLight(0xffb676, 3.1);
  sun.position.copy(SUN).multiplyScalar(90).setY(40);
  if (detail.shadows > 0) {
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(detail.shadows);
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
  scene.add(sun);
  // A soft light from where we look, so a jumper is never only a shadow against the sky.
  const fill = new THREE.DirectionalLight(0xffe3d0, 1.15);
  scene.add(fill, fill.target);
  /** Inside the plane there is only the light that the plane has: 1 is inside and 0 is outside. */
  const mood = (inside) => {
    const out = 1 - inside;
    sun.intensity = 3.1 * out;
    sky.intensity = 0.1 + 0.8 * out;
    fill.intensity = 0.1 + 1.05 * out;
    scene.environmentIntensity = 0.1 + 0.65 * out;
  };
  return { dome, fill, time, mood };
}

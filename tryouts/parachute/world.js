// The sky at sunset, and a made-up city with a made-up school in the middle, close to the lakes.
import * as THREE from "three";
import { buildLakes, gabledHouse, isTaken, planted, streetLamps } from "./lakes.js";
import { buildSchool } from "./school.js";
import { buildSpires } from "./spires.js";
import { GROUND, HAZE, SKY_COLOUR, SUN, random, houseWall, surface } from "./look.js";

function sky() {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { sun: { value: SUN } },
    vertexShader: `
      varying vec3 way;
      void main() {
        way = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec3 way;
      uniform vec3 sun;
      ${SKY_COLOUR}
      void main() {
        // A little noise, so the big screen shows no stripes.
        float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
        gl_FragColor = vec4(skyColour(normalize(way), sun) * (1.0 + (grain - 0.5) * 0.03), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(4800, 32, 24), material);
  dome.frustumCulled = false;
  return dome;
}

const BLOCK = 58;

/**
 * The old city: blocks of flats around a yard, five floors and a tiled roof, in the colours such
 * houses are painted. Here and there a park. Sorted by how far they are from the school, so fewer
 * houses only makes the city smaller.
 */
function city(count) {
  const next = random(42);
  const wall = houseWall(2.2);
  const roof = surface("tiles", 4, { bumps: "tiles-bumps" });
  // One house is half a side of the block.
  const houses = new THREE.InstancedMesh(gabledHouse(1.3, 1, 0.625), [wall, roof], count);
  const chimneys = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 2.6, 0.8), roof, count);
  const place = new THREE.Matrix4();
  const colour = new THREE.Color();
  const paints = [0xb98a4e, 0xa8674a, 0xc9b48c, 0x9c5a46, 0xb7a79a, 0xc79a62, 0x8f8a86, 0xd6c7ab];
  const turns = [0, 1, 2, 3].map((n) =>
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (n * Math.PI) / 2),
  );
  const yards = [];
  const parks = [];
  const blocks = [];
  for (let x = -30; x <= 30; x++) {
    for (let z = -30; z <= 30; z++) blocks.push({ x, z, far: Math.hypot(x, z) });
  }
  blocks.sort((a, b) => a.far - b.far);
  let i = 0;
  for (const { x: bx, z: bz } of blocks) {
    if (i + 8 > count) break;
    const [cx, cz] = [bx * BLOCK, bz * BLOCK];
    const corners = [-24, 0, 24].flatMap((dx) => [-24, 0, 24].map((dz) => [cx + dx, cz + dz]));
    const taken = corners.filter(([x, z]) => isTaken(x, z)).length;
    if (taken === corners.length) continue;
    if (taken === 0 && next() < 0.07) {
      parks.push([cx, cz]);
      continue;
    }
    if (taken === 0) yards.push([cx, cz]);
    const low = 14.5 + next() * 3;
    for (let side = 0; side < 4; side++) {
      for (const half of [-1, 1]) {
        const height = low + next() * 1.8;
        const at = new THREE.Vector3(18, GROUND, half * 11.6).applyQuaternion(turns[side]);
        at.x += cx;
        at.z += cz;
        // By the lakes and the row houses only a part of the block has room.
        if (isTaken(at.x, at.z)) continue;
        houses.setMatrixAt(
          i,
          place.compose(at, turns[side], new THREE.Vector3(11, height, side % 2 ? 23.2 : 24.4)),
        );
        houses.setColorAt(i, colour.set(paints[Math.floor(next() * paints.length)]));
        chimneys.setMatrixAt(i, place.makeTranslation(at.x + 0.6, GROUND + height * 1.28, at.z));
        i++;
      }
    }
  }
  houses.count = i;
  chimneys.count = i;
  const group = new THREE.Group();
  return group.add(houses, chimneys, ...green(yards, parks));
}

/** Grass and trees: a few in each yard close by, and many in the parks. */
function green(yards, parks) {
  const next = random(8);
  const spots = [];
  for (const [x, z] of yards.slice(0, 90))
    for (let n = 0; n < 2; n++) spots.push([x + (next() - 0.5) * 16, z + (next() - 0.5) * 16, 2.4]);
  for (const [x, z] of parks)
    for (let n = 0; n < 14; n++)
      spots.push([x + (next() - 0.5) * 42, z + (next() - 0.5) * 42, 3.4]);
  const lawns = [...yards.map((at) => [...at, 25]), ...parks.map((at) => [...at, 48])];
  const lawn = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 0.5, 1),
    new THREE.MeshStandardMaterial({ color: 0x4c5b34, roughness: 1 }),
    lawns.length,
  );
  const place = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  lawns.forEach(([x, z, size], i) => {
    const at = new THREE.Vector3(x, GROUND + 0.2, z);
    lawn.setMatrixAt(i, place.compose(at, turn, new THREE.Vector3(size, 1, size)));
  });
  const corners = yards.slice(0, 130).flatMap(([x, z]) => [
    [x + 27, z + 14],
    [x - 14, z + 27],
  ]);
  return [lawn, planted(spots, 3), streetLamps(corners)];
}

function ground() {
  // Far away, where there are no more houses, the ground itself shows blocks seen from above.
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const draw = canvas.getContext("2d");
  draw.fillStyle = "#4a4846";
  draw.fillRect(0, 0, 512, 512);
  draw.fillStyle = "#6f6a63";
  draw.fillRect(38, 38, 436, 436);
  draw.fillStyle = "#6e3526";
  draw.fillRect(50, 50, 412, 412);
  draw.fillStyle = "#8a4630";
  draw.fillRect(50, 50, 412, 46);
  draw.fillRect(50, 50, 46, 412);
  draw.fillStyle = "#3d4a2c";
  draw.fillRect(146, 146, 220, 220);
  // Street lamps.
  draw.fillStyle = "#ffcf86";
  for (let i = 0; i < 4; i++) {
    draw.fillRect(30, 70 + i * 120, 6, 6);
    draw.fillRect(70 + i * 120, 30, 6, 6);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const SIZE = 9000;
  texture.repeat.set(SIZE / BLOCK, SIZE / BLOCK);
  // The middle of a block lies in the middle of the picture.
  const middle = 0.5 - ((SIZE / (2 * BLOCK)) % 1);
  texture.offset.set(middle, middle);
  const plane = new THREE.Mesh(
    new THREE.CircleGeometry(SIZE / 2, 48),
    new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 1,
      emissive: 0xffffff,
      emissiveMap: texture,
      emissiveIntensity: 0.06,
    }),
  );
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = GROUND;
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
    const far = 45 + next() * 420;
    const round = next() * Math.PI * 2;
    cloud.position.set(Math.cos(round) * far, 230 + next() * 250, Math.sin(round) * far);
    const size = 90 + next() * 150;
    cloud.scale.set(next() < 0.5 ? size : -size, size * 0.8, 1);
    group.add(cloud);
  }
  return group;
}

export function buildWorld(scene, detail, renderer) {
  scene.fog = new THREE.Fog(HAZE, 350, 2900);
  const dome = sky();
  // What shiny and matt things alike get their light from: the same evening sky.
  const maker = new THREE.PMREMGenerator(renderer);
  const around = new THREE.Scene();
  around.add(dome);
  scene.environment = maker.fromScene(around, 0, 1, 6000).texture;
  scene.environmentIntensity = 0.75;
  maker.dispose();
  const { group: lakes, time } = buildLakes(detail);
  scene.add(
    dome,
    ground(),
    lakes,
    buildSpires(),
    buildSchool(),
    city(detail.houses),
    clouds(detail.clouds),
  );
  scene.add(new THREE.HemisphereLight(0xb9b4e8, 0x6a4a3c, 0.9));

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
  return { dome, fill, time };
}

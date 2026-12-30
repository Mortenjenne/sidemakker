// The sky at sunset, and a made-up city with a made-up school in the middle, close to the lakes.
import * as THREE from "three";
import { buildLakes, isTaken } from "./lakes.js";
import { GROUND, HAZE, SKY_COLOUR, SUN, random, windows } from "./look.js";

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
        vec3 colour = skyColour(normalize(way), sun);
        // A little noise, so the big screen shows no stripes.
        float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
        gl_FragColor = vec4(colour + (grain - 0.5) / 160.0, 1.0);
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(4800, 32, 24), material);
  dome.frustumCulled = false;
  return dome;
}

function city(count) {
  const next = random(42);
  // The four sides show windows, the roof doesn't.
  const lit = windows();
  const wall = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.95,
    emissive: 0xffffff,
    emissiveMap: lit,
    emissiveIntensity: 0.75,
  });
  const roof = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
  const shape = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const houses = new THREE.InstancedMesh(shape, [wall, wall, roof, roof, wall, wall], count);
  const place = new THREE.Matrix4();
  const colour = new THREE.Color();
  const turn = new THREE.Quaternion();
  const BLOCK = 58;
  // Blocks sorted by how far they are from the school, so fewer houses only makes the city smaller.
  const blocks = [];
  for (let x = -26; x <= 26; x++) {
    for (let z = -26; z <= 26; z++) blocks.push({ x, z, far: Math.hypot(x, z) });
  }
  blocks.sort((a, b) => a.far - b.far);
  let i = 0;
  for (const { x: bx, z: bz, far } of blocks) {
    if (next() < 0.08) continue;
    for (let n = 0; n < 8 && i < count; n++) {
      const x = bx * BLOCK + (n % 4) * 12.5 - 19 + (next() - 0.5) * 2;
      const z = bz * BLOCK + (n < 4 ? -14 : 14) + (next() - 0.5) * 3;
      if (isTaken(x, z)) continue;
      // An old city, where nearly every house has five floors, and lower ones towards the edge.
      const height = (14 + next() * 5) * Math.max(0.45, 1 - (far / 40) ** 2);
      place.compose(
        new THREE.Vector3(x, GROUND, z),
        turn,
        new THREE.Vector3(9.5 + next() * 3, height, 12 + next() * 6),
      );
      houses.setMatrixAt(i, place);
      houses.setColorAt(
        i,
        colour.setHSL(0.02 + next() * 0.09, 0.2 + next() * 0.25, 0.24 + next() * 0.22),
      );
      i++;
    }
  }
  houses.count = i;
  return houses;
}

function ground() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const draw = canvas.getContext("2d");
  draw.fillStyle = "#2b2f2c";
  draw.fillRect(0, 0, 256, 256);
  draw.fillStyle = "#3f423f";
  draw.fillRect(0, 0, 256, 26);
  draw.fillRect(0, 0, 26, 256);
  // Street lamps.
  draw.fillStyle = "#ffbd63";
  for (let i = 0; i < 6; i++) {
    draw.fillRect(24, 40 + i * 40, 3, 3);
    draw.fillRect(40 + i * 40, 24, 3, 3);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const SIZE = 9000;
  texture.repeat.set(SIZE / 58, SIZE / 58);
  texture.offset.set(0.5 - ((SIZE / 116) % 1) + 0.05, 0.5 - ((SIZE / 116) % 1) + 0.05);
  const plane = new THREE.Mesh(
    new THREE.CircleGeometry(SIZE / 2, 48),
    new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 1,
      emissive: 0xffffff,
      emissiveMap: texture,
      emissiveIntensity: 0.18,
    }),
  );
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = GROUND;
  return plane;
}

/** The school: long, low wings around the classroom, which lies on top like an open box. */
function school() {
  const group = new THREE.Group();
  const brick = new THREE.MeshStandardMaterial({ color: 0x8c4a35, roughness: 0.95 });
  const roof = new THREE.MeshStandardMaterial({ color: 0x4b5158, roughness: 0.95 });
  const add = (w, h, d, x, z) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [
      brick,
      brick,
      roof,
      roof,
      brick,
      brick,
    ]);
    mesh.position.set(x, GROUND + h / 2, z);
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  add(8.6, 4.48, 8.6, 0, 0);
  add(17, 5.6, 9, -12.9, 0);
  add(15, 5.6, 9, 12, 0);
  add(9, 5.0, 14, -16, 11.4);
  return group;
}

/** Soft clouds that the jumpers fall through. They always turn towards the camera. */
function clouds(count) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const draw = canvas.getContext("2d");
  const next = random(11);
  for (let i = 0; i < 26; i++) {
    const x = 34 + next() * 60;
    const y = 50 + next() * 30;
    const size = 14 + next() * 20;
    const soft = draw.createRadialGradient(x, y, 0, x, y, size);
    soft.addColorStop(0, "rgb(255 255 255 / 16%)");
    soft.addColorStop(1, "rgb(255 255 255 / 0%)");
    draw.fillStyle = soft;
    draw.fillRect(0, 0, 128, 128);
  }
  const material = new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(canvas),
    color: 0xffc7a3,
    transparent: true,
    opacity: 0.75,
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
    cloud.scale.set(size, size * 0.55, 1);
    group.add(cloud);
  }
  return group;
}

export function buildWorld(scene, detail) {
  scene.fog = new THREE.Fog(HAZE, 350, 2900);
  const dome = sky();
  const { group: lakes, time } = buildLakes(detail);
  scene.add(dome, ground(), lakes, school(), city(detail.houses), clouds(detail.clouds));
  scene.add(new THREE.HemisphereLight(0xb9b4e8, 0x6a4a3c, 1.5));

  const sun = new THREE.DirectionalLight(0xffb676, 3.1);
  sun.position.copy(SUN).multiplyScalar(60).setY(26);
  if (detail.shadows > 0) {
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(detail.shadows);
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 5, far: 120 });
    sun.shadow.bias = -0.0008;
    sun.shadow.normalBias = 0.02;
  }
  scene.add(sun);
  // A soft light from where we look, so a jumper is never only a shadow against the sky.
  const fill = new THREE.DirectionalLight(0xffe3d0, 1.15);
  scene.add(fill, fill.target);
  return { dome, fill, time };
}

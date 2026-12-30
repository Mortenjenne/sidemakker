// The sky at sunset, and a made-up city with a made-up school in the middle.
import * as THREE from "three";

export const SUN = new THREE.Vector3(-0.72, 0.2, -0.66).normalize();
const HAZE = 0xd98b62;

function random(seed) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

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
      void main() {
        vec3 dir = normalize(way);
        float up = clamp(dir.y, -0.15, 1.0);
        vec3 low = vec3(0.93, 0.42, 0.22);
        vec3 middle = vec3(0.52, 0.30, 0.48);
        vec3 high = vec3(0.055, 0.085, 0.24);
        vec3 colour = mix(low, middle, smoothstep(-0.02, 0.2, up));
        colour = mix(colour, high, smoothstep(0.12, 0.62, up));
        float towards = max(dot(dir, sun), 0.0);
        colour += vec3(1.0, 0.62, 0.24) * (pow(towards, 6.0) * 0.45 + pow(towards, 60.0) * 0.6);
        colour += vec3(1.0, 0.86, 0.6) * smoothstep(0.9992, 0.9997, towards) * 2.0;
        // A little noise, so the big screen shows no stripes.
        float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
        gl_FragColor = vec4(colour + (grain - 0.5) / 160.0, 1.0);
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(4800, 32, 24), material);
  dome.frustumCulled = false;
  return dome;
}

/** Rows of lit and dark windows. The same picture on every house, moved a little for each. */
function windows() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const draw = canvas.getContext("2d");
  const next = random(7);
  draw.fillStyle = "#000";
  draw.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const lit = next();
      if (lit < 0.52) continue;
      draw.fillStyle = lit > 0.8 ? "#ffcf7a" : "#a8622c";
      draw.fillRect(x * 16 + 4, y * 16 + 4, 8, 8);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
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
  for (const { x: bx, z: bz, far } of blocks.slice(1)) {
    if (far > 1.5 && next() < 0.12) continue;
    for (let n = 0; n < 8 && i < count; n++) {
      const x = bx * BLOCK + (n % 4) * 12.5 - 19 + (next() - 0.5) * 2;
      const z = bz * BLOCK + (n < 4 ? -14 : 14) + (next() - 0.5) * 3;
      // Low houses next to the school, so it can be seen, and lower again towards the edge of the city.
      const tall = far < 2 ? 7 : 26 * Math.max(0.15, 1 - far / 26);
      const height = 6 + next() ** 3 * tall;
      place.compose(
        new THREE.Vector3(x, -4.5, z),
        turn,
        new THREE.Vector3(9.5 + next() * 3, height, 12 + next() * 6),
      );
      houses.setMatrixAt(i, place);
      houses.setColorAt(
        i,
        colour.setHSL(0.02 + next() * 0.07, 0.22 + next() * 0.2, 0.2 + next() * 0.2),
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
  plane.position.y = -4.5;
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
    mesh.position.set(x, -4.5 + h / 2, z);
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
  scene.add(dome, ground(), school(), city(detail.houses), clouds(detail.clouds));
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
  return { dome, fill };
}

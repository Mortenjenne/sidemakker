// Three long lakes in a row with bridges between them, trees along the banks, and rows of small old
// houses on the school's side. Everything is made up from a few measures in metres.
import * as THREE from "three";
import { GROUND, HAZE, SKY_COLOUR, SUN, random, windows } from "./look.js";

const LAKE = { from: -72, to: -166, length: 250, bridge: 20 };
const LAKES = [-1, 0, 1].map((n) => n * (LAKE.length + LAKE.bridge) + 30);
const HOUSES = { x: 172, from: -52, to: 176 };

/** Is there water or an old house here, so that the rest of the city must keep away? */
export function isTaken(x, z) {
  const byTheLakes = Math.abs(x - LAKES[1]) < 430 && z < LAKE.from + 24 && z > LAKE.to - 24;
  const amongHouses = Math.abs(x) < HOUSES.x + 14 && z > HOUSES.from - 12 && z < HOUSES.to + 14;
  return byTheLakes || amongHouses;
}

/** A lake seen from above, with round corners and banks that aren't quite straight. */
function outline(length, width, wider) {
  const shape = new THREE.Shape();
  const x = length / 2 + wider;
  const y = width / 2 + wider;
  const r = 26 + wider;
  shape.moveTo(-x + r, -y);
  shape.bezierCurveTo(-x / 3, -y + 5, x / 3, -y - 4, x - r, -y);
  shape.quadraticCurveTo(x, -y, x, -y + r);
  shape.lineTo(x, y - r);
  shape.quadraticCurveTo(x, y, x - r, y);
  shape.bezierCurveTo(x / 3, y - 4, -x / 3, y + 5, -x + r, y);
  shape.quadraticCurveTo(-x, y, -x, y - r);
  shape.lineTo(-x, -y + r);
  shape.quadraticCurveTo(-x, -y, -x + r, -y);
  return new THREE.ShapeGeometry(shape, 10);
}

/** Mirrors the same sky as the dome, broken by small waves. */
function water(time) {
  return new THREE.ShaderMaterial({
    uniforms: { sun: { value: SUN }, time, haze: { value: new THREE.Color(HAZE) } },
    // The water lies just above the ground, and far away the two are too close to tell apart.
    polygonOffset: true,
    polygonOffsetFactor: -6,
    polygonOffsetUnits: -6,
    vertexShader: `
      varying vec3 place;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        place = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      varying vec3 place;
      uniform vec3 sun;
      uniform vec3 haze;
      uniform float time;
      ${SKY_COLOUR}
      void main() {
        vec3 way = place - cameraPosition;
        float far = length(way);
        way /= far;
        vec2 p = place.xz;
        // The waves are calmer far away, where they would only flicker.
        float calm = 1.0 / (1.0 + far * 0.012);
        vec2 wave = vec2(
          sin(p.x * 0.9 + time * 1.1) + sin(p.x * 0.37 + p.y * 0.61 - time * 0.8),
          sin(p.y * 1.1 - time) + sin(p.y * 0.43 - p.x * 0.52 + time * 0.7));
        vec3 up = normalize(vec3(wave.x * 0.05 * calm, 1.0, wave.y * 0.05 * calm));
        vec3 mirrored = reflect(way, up);
        mirrored.y = abs(mirrored.y);
        float glance = 0.45 + 0.55 * pow(1.0 - max(dot(-way, up), 0.0), 3.0);
        vec3 deep = vec3(0.03, 0.07, 0.12);
        // Seen from above water mirrors the dark top of the sky. A little of the sunset looks better.
        mirrored.y *= 0.55;
        vec3 colour = mix(deep, skyColour(normalize(mirrored), sun), glance);
        colour = mix(colour, haze, smoothstep(350.0, 2900.0, far));
        gl_FragColor = vec4(colour, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

function lakes(time) {
  const group = new THREE.Group();
  const wet = water(time);
  const bank = new THREE.MeshStandardMaterial({
    color: 0x6d6a5c,
    roughness: 1,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const width = LAKE.from - LAKE.to;
  for (const x of LAKES) {
    for (const [material, wider, y] of [
      [bank, 7, 0.25],
      [wet, 0, 0.5],
    ]) {
      const mesh = new THREE.Mesh(outline(LAKE.length, width, wider), material);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x, GROUND + y, (LAKE.from + LAKE.to) / 2);
      group.add(mesh);
    }
  }
  return group;
}

function trees(count) {
  const next = random(23);
  const shape = new THREE.IcosahedronGeometry(1, 1);
  const leaves = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
  const all = new THREE.InstancedMesh(shape, leaves, count);
  const place = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  const colour = new THREE.Color();
  const length = LAKES[2] - LAKES[0] + LAKE.length;
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? LAKE.from + 10 : LAKE.to - 10;
    const x = LAKES[1] + ((Math.floor(i / 2) + 0.5) / (count / 2) - 0.5) * length;
    const size = 3 + next() * 1.8;
    place.compose(
      new THREE.Vector3(x + next() * 2, GROUND + 3 + size * 0.6, side + (next() - 0.5) * 3),
      turn,
      new THREE.Vector3(size, size * 1.15, size),
    );
    all.setMatrixAt(i, place);
    all.setColorAt(i, colour.setHSL(0.2 + next() * 0.09, 0.32, 0.17 + next() * 0.09));
  }
  return all;
}

/** A house one metre long, wide and high, and its roof on top with the ridge along the row. */
function gabledHouse() {
  const w = 0.5;
  const top = 1.62;
  const walls = [
    // Two long sides, then the two ends with their triangles.
    [w, 0, -w, w, 1, -w, w, 1, w],
    [w, 0, -w, w, 1, w, w, 0, w],
    [-w, 0, w, -w, 1, w, -w, 1, -w],
    [-w, 0, w, -w, 1, -w, -w, 0, -w],
    [-w, 0, w, w, 0, w, w, 1, w],
    [-w, 0, w, w, 1, w, -w, 1, w],
    [-w, 1, w, w, 1, w, 0, top, w],
    [w, 0, -w, -w, 0, -w, -w, 1, -w],
    [w, 0, -w, -w, 1, -w, w, 1, -w],
    [w, 1, -w, -w, 1, -w, 0, top, -w],
  ];
  const roof = [
    [w, 1, -w, 0, top, -w, 0, top, w],
    [w, 1, -w, 0, top, w, w, 1, w],
    [-w, 1, w, 0, top, w, 0, top, -w],
    [-w, 1, w, 0, top, -w, -w, 1, -w],
  ];
  const points = [...walls, ...roof].flat();
  // Three windows along the long sides and two floors. The ends have none.
  const uv = [];
  for (let i = 0; i < points.length; i += 3) {
    const isLongSide = i < 4 * 9;
    uv.push(isLongSide ? (points[i + 2] + w) * 0.375 : 0, isLongSide ? points[i + 1] * 0.25 : 0);
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  shape.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  shape.addGroup(0, walls.length * 3, 0);
  shape.addGroup(walls.length * 3, roof.length * 3, 1);
  shape.computeVertexNormals();
  return shape;
}

/** Many short streets side by side, all of them leading down to the water. */
function oldHouses() {
  const next = random(5);
  const spots = [];
  for (let row = 0, x = -HOUSES.x; x <= HOUSES.x; row++, x += row % 2 ? 19 : 14) {
    for (let z = HOUSES.from; z < HOUSES.to; z += 6.4) {
      const atSchool = x > -44 && x < 34 && z > -32 && z < 40;
      const crossesStreet = Math.abs(z - 62) < 6 || Math.abs(z - 122) < 6;
      if (!atSchool && !crossesStreet) spots.push([x, z]);
    }
  }
  const wall = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.95,
    emissive: 0xffffff,
    emissiveMap: windows(),
    emissiveIntensity: 0.8,
  });
  const roof = new THREE.MeshStandardMaterial({ color: 0xb98d80, roughness: 1 });
  const all = new THREE.InstancedMesh(gabledHouse(), [wall, roof], spots.length);
  const place = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  const colour = new THREE.Color();
  // Brick, ochre, cream and a pale red, as old houses are painted.
  const paints = [0x8d6455, 0x9b7a62, 0xb39a6c, 0xc4b79c, 0x93796d];
  spots.forEach(([x, z], i) => {
    place.compose(
      new THREE.Vector3(x, GROUND, z),
      turn,
      new THREE.Vector3(8, 5.6 + next() * 0.7, 6.4),
    );
    all.setMatrixAt(i, place);
    all.setColorAt(i, colour.set(paints[Math.floor(next() * paints.length)]));
  });
  return all;
}

export function buildLakes(detail) {
  const time = { value: 0 };
  const group = new THREE.Group();
  group.add(lakes(time), trees(detail.trees), oldHouses());
  return { group, time };
}

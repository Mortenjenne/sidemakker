// Three long lakes in a row with bridges between them, trees along the banks, and rows of small old
// houses on the school's side. Everything is made up from a few measures in metres.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { many } from "./furniture.js";
import { GROUND, HAZE, SKY_COLOUR, SUN, random, houseWall, surface } from "./look.js";

const LAKE = { from: -40, to: -138, length: 250, bridge: 20 };
const LAKES = [-1, 0, 1].map((n) => n * (LAKE.length + LAKE.bridge) + 30);
const HOUSES = { x: 176, from: -12, to: 190 };

/** Is there water or an old house here, so that the rest of the city must keep away? */
export function isTaken(x, z) {
  const byTheLakes = Math.abs(x - LAKES[1]) < 430 && z < LAKE.from + 24 && z > LAKE.to - 24;
  const amongHouses = Math.abs(x) < HOUSES.x + 14 && z > HOUSES.from - 14 && z < HOUSES.to + 14;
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
        vec3 deep = vec3(0.015, 0.05, 0.075);
        // Seen from above water mirrors the dark top of the sky. A little of the sunset looks better.
        mirrored.y *= 0.4;
        vec3 colour = mix(deep, skyColour(normalize(mirrored), sun), glance);
        colour = mix(colour, haze, smoothstep(350.0, 2900.0, far) * 0.8);
        gl_FragColor = vec4(colour, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

function lakes(time) {
  const group = new THREE.Group();
  const wet = water(time);
  const bank = surface("pavement", 3, {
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

/** A crown of several uneven balls of leaves, darker underneath. */
function crown(balls) {
  const next = random(41);
  const leaves = Array.from({ length: balls }, (_, i) => {
    const size = i === 0 ? 0.72 : 0.36 + next() * 0.22;
    const ball = new THREE.IcosahedronGeometry(size, 1);
    const round = i * 2.4;
    const out = i === 0 ? 0 : 0.5 + next() * 0.16;
    ball.translate(Math.cos(round) * out, (next() - 0.4) * 0.8, Math.sin(round) * out);
    return ball;
  });
  const shape = mergeGeometries(leaves);
  const points = shape.attributes.position;
  const shades = [];
  const point = new THREE.Vector3();
  for (let i = 0; i < points.count; i++) {
    point.fromBufferAttribute(points, i);
    const rough = Math.sin(point.x * 23 + point.y * 17) * Math.sin(point.z * 21 - point.y * 13);
    point.multiplyScalar(1 + rough * 0.07);
    points.setXYZ(i, point.x, point.y, point.z);
    const shade = 0.55 + 0.45 * Math.min(1, Math.max(0, point.y + 0.6)) + rough * 0.25;
    shades.push(shade, shade, shade);
  }
  shape.setAttribute("color", new THREE.Float32BufferAttribute(shades, 3));
  // The light falls on the crown as a whole, so the small sides don't show.
  const normals = shape.attributes.normal;
  for (let i = 0; i < points.count; i++) {
    point.fromBufferAttribute(points, i).normalize();
    normals.setXYZ(i, point.x, point.y, point.z);
  }
  return shape;
}

/** Trees at the given places: [x, z, how large the crown is]. */
export function planted(spots, balls = 4) {
  const next = random(23);
  const leaves = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  const bark = new THREE.MeshStandardMaterial({ color: 0x3d3129, roughness: 1 });
  const crowns = new THREE.InstancedMesh(crown(balls), leaves, spots.length);
  const trunk = new THREE.CylinderGeometry(0.09, 0.14, 1.6, 6);
  const trunks = new THREE.InstancedMesh(trunk, bark, spots.length);
  const place = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const colour = new THREE.Color();
  spots.forEach(([x, z, wide], i) => {
    const size = wide * (0.85 + next() * 0.4);
    turn.setFromAxisAngle(up, next() * 6.3);
    const whole = new THREE.Vector3(size, size * 1.1, size);
    crowns.setMatrixAt(i, place.compose(new THREE.Vector3(x, GROUND + size * 2, z), turn, whole));
    crowns.setColorAt(i, colour.setHSL(0.2 + next() * 0.09, 0.36, 0.2 + next() * 0.1));
    trunks.setMatrixAt(i, place.compose(new THREE.Vector3(x, GROUND + size * 0.8, z), turn, whole));
  });
  crowns.castShadow = balls > 4;
  return new THREE.Group().add(crowns, trunks);
}

/** Large chestnuts along both banks, with a gap where the school is seen from the water. */
function chestnuts(count) {
  const next = random(23);
  const length = LAKES[2] - LAKES[0] + LAKE.length;
  const spots = [];
  for (let i = 0; i < count; i++) {
    const isNear = i % 2 === 1;
    const along = LAKES[1] + ((Math.floor(i / 2) + 0.5) / (count / 2) - 0.5) * length;
    const x = along + next() * 2;
    if (isNear && x > -26 && x < 34) continue;
    spots.push([x, (isNear ? LAKE.from + 9 : LAKE.to - 9) + (next() - 0.5) * 3, 3.6]);
  }
  return planted(spots, 9);
}

/** What lies under the row houses and around the water, instead of the city's streets. */
function floors() {
  const group = new THREE.Group();
  const look = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 };
  for (const [name, wide, deep, x, z] of [
    ["asphalt", 2 * HOUSES.x + 22, HOUSES.to - HOUSES.from + 24, 0, (HOUSES.from + HOUSES.to) / 2],
    ["pavement", 860, LAKE.from - LAKE.to + 52, LAKES[1], (LAKE.from + LAKE.to) / 2],
  ]) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wide, deep), surface(name, 5, look));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, GROUND + 0.08, z);
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}

/**
 * A house one metre long, wide and high, and its roof on top with the ridge along the row. `top` is
 * how high the ridge is. The picture of windows is laid on `across` by `up` of itself.
 */
export function gabledHouse(top, across, up) {
  const w = 0.5;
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
    uv.push(isLongSide ? (points[i + 2] + w) * across : 0, isLongSide ? points[i + 1] * up : 0);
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
      const atSchool = x > -58 && x < 66 && z < 48;
      const crossesStreet = Math.abs(z - 62) < 6 || Math.abs(z - 122) < 6;
      if (!atSchool && !crossesStreet) spots.push([x, z]);
    }
  }
  const wall = houseWall(1.6);
  const roof = surface("tiles", 3.2, { bumps: "tiles-bumps" });
  const gardens = [];
  for (const [x, z] of spots)
    if (next() < 0.32) gardens.push([x + 6.6, z + next() * 3, 1.1 + next() * 0.7]);
  const all = new THREE.InstancedMesh(gabledHouse(1.62, 0.375, 0.25), [wall, roof], spots.length);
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
  all.castShadow = true;
  all.receiveShadow = true;
  const group = new THREE.Group().add(all, planted(gardens, 3));
  // Chimneys, and a small window in the roof of every other house.
  const brick = surface("brick-pale", 1.6);
  const chimneys = spots.map(([x, z]) => [x, GROUND + 9.6, z + 3]);
  many(group, new THREE.BoxGeometry(0.7, 1.7, 0.7), brick, chimneys);
  const dormer = new THREE.BoxGeometry(1.7, 1.2, 1.5);
  const inRoof = spots.flatMap(([x, z], i) => [
    [x + 2.5, GROUND + 7.1, z],
    ...(i % 2 ? [[x - 2.5, GROUND + 7.1, z]] : []),
  ]);
  many(group, dormer, new THREE.MeshStandardMaterial({ color: 0x4b5158, roughness: 0.8 }), inRoof);
  const pane = new THREE.BoxGeometry(1.76, 0.75, 0.9);
  const lit = new THREE.MeshStandardMaterial({
    color: 0x1d2530,
    emissive: 0xffb765,
    emissiveIntensity: 0.9,
  });
  many(group, pane, lit, inRoof);
  return group;
}

/** Old neon signs on the roofs across the water, mirrored in it on a calm evening. */
function neon() {
  const group = new THREE.Group();
  const colours = [0xff4a5c, 0x4ad0ff, 0xffd23f, 0x5cff9a, 0xff7ad9, 0xffffff];
  colours.forEach((color, i) => {
    const light = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(5),
      fog: false,
    });
    const x = LAKES[1] - 190 + i * 74;
    for (const [long, y] of [
      [13 - (i % 3) * 3, 19],
      [8 + (i % 2) * 4, 16.6],
    ]) {
      const tube = new THREE.Mesh(new THREE.BoxGeometry(long, 0.7, 0.4), light);
      tube.position.set(x, GROUND + y, LAKE.to - 27);
      group.add(tube);
    }
  });
  return group;
}

/** Lamps along the water and on the bridges, and stone rails where the bridges cross. */
function lampsAndBridges() {
  const group = new THREE.Group();
  const spots = [];
  for (let x = LAKES[0] - 125; x < LAKES[2] + 125; x += 22)
    for (const z of [LAKE.from + 5.5, LAKE.to - 5.5])
      if (Math.abs(x) > 24 || z < -60) spots.push([x, z]);
  const stone = surface("pavement", 3);
  const rail = new THREE.BoxGeometry(0.5, 1.1, LAKE.from - LAKE.to);
  const pillar = new THREE.BoxGeometry(1.4, 3.4, 1.4);
  const rails = [];
  const pillars = [];
  for (const middle of [(LAKES[0] + LAKES[1]) / 2, (LAKES[1] + LAKES[2]) / 2]) {
    for (const side of [-8, 8]) {
      rails.push([middle + side, GROUND + 1, (LAKE.from + LAKE.to) / 2]);
      for (let z = LAKE.to + 8; z < LAKE.from; z += 20) {
        pillars.push([middle + side, GROUND + 1.7, z]);
        spots.push([middle + side, z + 10]);
      }
    }
  }
  many(group, rail, stone, rails);
  many(group, pillar, stone, pillars);
  group.add(streetLamps(spots));
  return group;
}

/** Old street lamps: a dark post and a warm globe. */
export function streetLamps(spots) {
  const post = new THREE.CylinderGeometry(0.05, 0.11, 4.4, 6);
  const iron = new THREE.MeshStandardMaterial({ color: 0x1c2024, roughness: 0.6 });
  const warm = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xffc77d).multiplyScalar(3.2),
  });
  const group = new THREE.Group();
  const at = (y) => spots.map(([x, z]) => [x, GROUND + y, z]);
  many(group, post, iron, at(2.2));
  many(group, new THREE.IcosahedronGeometry(0.27, 1), warm, at(4.55)).castShadow = false;
  return group;
}

export function buildLakes(detail) {
  const time = { value: 0 };
  const group = new THREE.Group();
  group.add(floors(), lakes(time), chestnuts(detail.trees), oldHouses(), neon(), lampsAndBridges());
  return { group, time };
}

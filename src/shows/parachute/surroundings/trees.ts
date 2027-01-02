import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { canvasOf, worn } from "../look/canvas";
import { GROUND } from "../look/light";
import { random } from "../look/random";

/** Where a tree stands, and how large its crown is. */
export type Tree = readonly [x: number, z: number, wide: number];

/** A bunch of leaves with nothing between them, drawn small and many times. */
function leafPicture() {
  const { canvas, draw } = canvasOf(128, 128);
  const next = random(73);
  for (let i = 0; i < 95; i++) {
    const out = Math.sqrt(next()) * 52;
    const round = next() * Math.PI * 2;
    const light = 120 + next() * 135;
    draw.fillStyle = `rgb(${light} ${light} ${light * 0.9})`;
    draw.beginPath();
    draw.ellipse(
      64 + Math.cos(round) * out,
      64 + Math.sin(round) * out,
      9,
      4.6,
      next() * Math.PI,
      0,
      7,
    );
    draw.fill();
  }
  return worn(canvas);
}

/** A crown of many bunches of leaves around a dark middle. The light falls on it as a whole. */
export function crown(bunches: number) {
  const next = random(41);
  const shapes: THREE.BufferGeometry[] = [];
  const wide = bunches > 40 ? 0.72 : 1;
  for (let i = 0; i < bunches; i++) {
    // Spread evenly over a ball, and some of them further in.
    const up = 1 - (2 * (i + 0.5)) / bunches;
    const flat = Math.sqrt(1 - up * up);
    const far = 0.62 + next() * 0.3;
    const place = new THREE.Vector3(Math.cos(i * 2.4) * flat, up * 0.95, Math.sin(i * 2.4) * flat);
    const bunch = new THREE.PlaneGeometry(wide, wide);
    bunch.rotateZ(next() * 6);
    bunch.lookAt(place.clone().add(new THREE.Vector3(next() - 0.5, next() - 0.5, next() - 0.5)));
    bunch.translate(place.x * far, place.y * far, place.z * far);
    shapes.push(bunch.toNonIndexed());
  }
  const shape = mergeGeometries(shapes);
  const points = shape.getAttribute("position");
  const normals = shape.getAttribute("normal");
  const shades: number[] = [];
  const point = new THREE.Vector3();
  for (let i = 0; i < points.count; i++) {
    point.fromBufferAttribute(points, i);
    const shade = 0.5 + 0.5 * Math.min(1, Math.max(0, point.y * 0.7 + 0.6));
    shades.push(shade, shade, shade);
    point.normalize();
    normals.setXYZ(i, point.x, point.y, point.z);
  }
  shape.setAttribute("color", new THREE.Float32BufferAttribute(shades, 3));
  return shape;
}

/** Leaves for a crown or a bush. Seen from behind, a leaf gets the same light as from the front. */
export function foliage() {
  const leaves = new THREE.MeshStandardMaterial({
    map: leafPicture(),
    alphaTest: 0.4,
    side: THREE.DoubleSide,
    vertexColors: true,
    roughness: 1,
  });
  leaves.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <normal_fragment_begin>",
      "vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;",
    );
  };
  return leaves;
}

/** Trees at the given places. Those seen close by have more leaves. */
export function planted(spots: readonly Tree[], isNear = false) {
  const next = random(23);
  const leaves = foliage();
  const inside = new THREE.MeshStandardMaterial({ color: 0x1d2612, roughness: 1 });
  const bark = new THREE.MeshStandardMaterial({ color: 0x3d3129, roughness: 1 });
  const crowns = new THREE.InstancedMesh(crown(isNear ? 90 : 22), leaves, spots.length);
  const middles = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(isNear ? 0.6 : 0.68, isNear ? 1 : 0),
    inside,
    spots.length,
  );
  const trunk = new THREE.CylinderGeometry(0.06, 0.1, 1.8, isNear ? 8 : 5);
  const trunks = new THREE.InstancedMesh(trunk, bark, spots.length);
  const place = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const colour = new THREE.Color();
  spots.forEach(([x, z, wide], i) => {
    const size = wide * (0.85 + next() * 0.4);
    turn.setFromAxisAngle(up, next() * 6.3);
    const whole = new THREE.Vector3(size, size * (1.05 + next() * 0.25), size);
    place.compose(new THREE.Vector3(x, GROUND + size * 2.1, z), turn, whole);
    crowns.setMatrixAt(i, place);
    middles.setMatrixAt(i, place);
    crowns.setColorAt(i, colour.setHSL(0.22 + next() * 0.08, 0.5, 0.17 + next() * 0.09));
    trunks.setMatrixAt(i, place.compose(new THREE.Vector3(x, GROUND + size * 0.9, z), turn, whole));
  });
  crowns.castShadow = isNear;
  crowns.receiveShadow = false;
  return new THREE.Group().add(crowns, middles, trunks);
}

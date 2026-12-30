// Water, trees and street lamps, for the lakes and the streets.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { many } from "./furniture.js";
import { GROUND, HAZE, SKY_COLOUR, SUN, random } from "./look.js";

/** Mirrors the same sky as the dome, broken by small waves. */
export function water(time) {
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
      float dice(vec2 p) {
        p = fract(p * vec2(0.1031, 0.1137));
        p += dot(p, p.yx + 33.33);
        return fract((p.x + p.y) * p.x * 7.13);
      }
      float bumps(vec2 p) {
        vec2 cell = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(dice(cell), dice(cell + vec2(1, 0)), f.x),
          mix(dice(cell + vec2(0, 1)), dice(cell + vec2(1, 1)), f.x), f.y);
      }
      /** Which way uneven water leans here. */
      vec2 slope(vec2 p) {
        float here = bumps(p);
        return (vec2(bumps(p + vec2(0.35, 0)), bumps(p + vec2(0, 0.35))) - here) * 3.0;
      }
      void main() {
        vec3 way = place - cameraPosition;
        float far = length(way);
        way /= far;
        vec2 p = place.xz;
        // Small waves close by. From high up only the wind's larger patches can be seen.
        float near = 1.0 / (1.0 + far * 0.03);
        vec2 drift = vec2(time * 0.5, time * 0.32);
        vec2 wave = (slope(p * 0.8 + drift) + slope(p.yx * 1.7 - drift * 1.6) * 0.6) * near * 2.6
          + slope(p * 0.045 + drift * 0.05) * 0.5
          + slope(p * 0.17 - drift * 0.2) * 0.55 * (0.25 + near);
        vec3 up = normalize(vec3(wave.x * 0.055, 1.0, wave.y * 0.055));
        vec3 mirrored = reflect(way, up);
        mirrored.y = abs(mirrored.y);
        float glance = 0.45 + 0.55 * pow(1.0 - max(dot(-way, up), 0.0), 3.0);
        vec3 deep = vec3(0.015, 0.05, 0.075);
        // Seen from above water mirrors the dark top of the sky. A little of the sunset looks better.
        mirrored.y *= 0.4;
        vec3 colour = mix(deep, skyColour(normalize(mirrored), sun), glance);
        colour = mix(colour, haze, smoothstep(300.0, 850.0, far));
        gl_FragColor = vec4(colour, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/** A bunch of leaves with nothing between them, drawn small and many times. */
function leafPicture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const draw = canvas.getContext("2d");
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
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** A crown of many bunches of leaves around a dark middle. The light falls on it as a whole. */
export function crown(bunches) {
  const next = random(41);
  const shapes = [];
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
  const points = shape.attributes.position;
  const normals = shape.attributes.normal;
  const shades = [];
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

/** Trees at the given places: [x, z, how large the crown is]. Those seen close by have more leaves. */
export function planted(spots, isNear = false) {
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

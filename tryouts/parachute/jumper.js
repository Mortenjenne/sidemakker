// The class in the air: a real body in a flight suit, with a helmet and a parachute bag. The body
// and its skeleton are made from MakeHuman's open data, see assets/README.md. figure.js says how the
// joints turn, and this file turns the bones of the model the same way.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";

const DOWN = new THREE.Vector3(0, -1, 0);
const X = new THREE.Vector3(1, 0, 0);

let model = null;

/** Fetches the model once, before anything is shown. */
export async function loadJumper() {
  model = (await new GLTFLoader().loadAsync("assets/jumper.glb")).scene;
}

/** The suit: light cloth with folds, and yoke, sleeves and stripes in the jumper's own colour. */
function suitOf(own) {
  const material = new THREE.MeshStandardMaterial({ roughness: 0.78 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.own = { value: own };
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        attribute float _kind;
        varying vec3 rest;
        varying vec3 restNormal;
        varying float kind;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        rest = position;
        restNormal = normal;
        kind = _kind;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform vec3 own;
        varying vec3 rest;
        varying vec3 restNormal;
        varying float kind;
        float line(float at, float wide) { return 1.0 - smoothstep(wide, wide + 0.004, abs(at)); }
        // Folds in the cloth, deepest where a body bends.
        float folds(vec3 p) {
          float knee = exp(-pow((p.y + 0.42) * 7.0, 2.0));
          float waist = exp(-pow((p.y - 0.02) * 8.0, 2.0));
          float elbow = exp(-pow((abs(p.x) - 0.35) * 9.0, 2.0)) * step(0.1, p.y);
          float deep = 0.25 + knee + waist + elbow;
          float a = sin(p.y * 58.0 + sin(p.x * 21.0) * 2.0 + sin(p.z * 17.0) * 1.6);
          float b = sin(p.y * 31.0 - p.x * 44.0 + sin(p.z * 26.0) * 1.3);
          return (a * 0.6 + b * 0.4) * deep * 0.0022;
        }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float x = abs(rest.x);
        float isBody = 1.0 - step(0.19, x) * step(0.08, rest.y);
        float yoke = smoothstep(0.0, 0.006, rest.y - 0.36 + x * 0.35);
        float side = smoothstep(0.86, 0.9, abs(restNormal.x)) * step(rest.y, 0.34);
        float sleeve = (1.0 - isBody) * smoothstep(0.62, 0.68, restNormal.y);
        vec3 cloth = mix(vec3(0.80, 0.82, 0.85), own, clamp(max(yoke * isBody, max(side * isBody, sleeve)), 0.0, 1.0));
        float strap = isBody * step(0.0, rest.y) * step(rest.y, 0.53) * line(x - 0.088, 0.019);
        strap = max(strap, isBody * line(rest.y - 0.05, 0.02));
        strap = max(strap, line(rest.y + 0.13 - x * 0.25, 0.019) * step(rest.y, 0.0));
        strap = max(strap, isBody * step(0.0, rest.z) * line(rest.y - 0.3, 0.014) * step(x, 0.09));
        cloth = mix(cloth, vec3(0.035, 0.037, 0.042), strap);
        cloth *= 1.0 - 0.75 * isBody * step(0.0, rest.z) * line(rest.x, 0.0025) * step(-0.1, rest.y);
        float pad = step(0.0, rest.z) * smoothstep(0.075, 0.068, length((rest - vec3(sign(rest.x) * 0.152, -0.43, 0.09)) * vec3(1.0, 0.8, 0.4)));
        float boot = smoothstep(-0.735, -0.745, rest.y);
        float dark = max(max(boot, step(0.5, kind)), pad);
        cloth = mix(cloth, vec3(0.03, 0.032, 0.036), dark);
        diffuseColor.rgb = cloth;`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        float fold = folds(rest) * (1.0 - dark);
        vec3 across = dFdx(-vViewPosition);
        vec3 along = dFdy(-vViewPosition);
        vec3 r1 = cross(along, normal);
        vec3 r2 = cross(normal, across);
        float turned = dot(across, r1);
vec3 bent = abs(turned) * normal - sign(turned) * (dFdx(fold) * r1 + dFdy(fold) * r2);
        // Seen exactly from the side there is no way to tell which way a surface faces. One such
        // point would spread over the whole picture through the glow.
        if (dot(bent, bent) > 1e-22) normal = normalize(bent);
        if (!(dot(normal, normal) > 0.5)) normal = vec3(0.0, 0.0, 1.0);`,
      );
  };
  // One program for all of them. Only the colour differs.
  material.customProgramCacheKey = () => "suit";
  return material;
}

/** Things worn on top. They are stiff, so each is drawn in one go for the whole class. */
function gear(detail) {
  const round = detail * 6;
  const shell = new THREE.SphereGeometry(0.152, round, detail * 4).scale(0.93, 1.05, 1.08);
  const rim = new THREE.TorusGeometry(0.122, 0.013, 6, round).scale(1, 0.62, 1).rotateX(0.05);
  // A piece of a ball, wide enough to see to both sides.
  const visor = new THREE.SphereGeometry(0.149, round, detail * 3, 0.32, Math.PI - 0.64, 1.12, 0.82)
    .scale(0.95, 1, 1.12)
    .translate(0, 0.004, 0.004);
  const chin = new THREE.TorusGeometry(0.115, 0.03, 8, round, Math.PI)
    .rotateX(Math.PI / 2)
    .scale(1, 1.2, 1.12);
  const collar = new THREE.CylinderGeometry(0.066, 0.098, 0.12, round);
  const bag = new RoundedBoxGeometry(0.3, 0.42, 0.13, 3, 0.05);
  const flap = new RoundedBoxGeometry(0.24, 0.13, 0.05, 2, 0.02);
  const cloth = { roughness: 0.8, metalness: 0 };
  const paint = { roughness: 0.22, metalness: 0.05 };
  return [
    { bone: "neck", shape: shell.translate(0, 0.15, 0.012), ...paint, own: 1 },
    {
      bone: "neck",
      shape: visor.translate(0, 0.15, 0.012),
      roughness: 0.04,
      metalness: 0.9,
      color: 0x2b2f3a,
    },
    {
      bone: "neck",
      shape: rim.translate(0, 0.158, 0.105),
      roughness: 0.5,
      metalness: 0,
      color: 0x14161a,
    },
    { bone: "neck", shape: chin.translate(0, 0.075, 0.012), ...paint, color: 0xf1f2f4 },
    { bone: "neck", shape: collar.translate(0, 0.02, 0.005), ...cloth, color: 0x17191d },
    { bone: "chest", shape: bag.translate(0, 0.07, -0.185), ...cloth, own: 0.62 },
    { bone: "chest", shape: flap.translate(0, 0.16, -0.25), ...cloth, color: 0x17191d },
  ].map(({ bone, shape, own, color = 0xffffff, ...look }) => ({
    bone,
    shape,
    own,
    material: new THREE.MeshStandardMaterial({ color, ...look }),
  }));
}

/** The turn that takes a limb from how the model holds it to straight down. */
function toHang(from, to) {
  return new THREE.Quaternion().setFromUnitVectors(to.clone().sub(from).normalize(), DOWN);
}

export class Crowd {
  constructor(colours, detail) {
    this.group = new THREE.Group();
    this.people = colours.map((own) => this.#person(own));
    this.gear = gear(detail).map(({ bone, shape, own, material }) => {
      const mesh = new THREE.InstancedMesh(shape, material, colours.length);
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      if (own) {
        colours.forEach((colour, i) => mesh.setColorAt(i, colour.clone().multiplyScalar(own)));
      }
      this.group.add(mesh);
      return { mesh, bone };
    });
  }

  #person(own) {
    const scene = clone(model);
    const bones = {};
    scene.traverse((node) => {
      if (node.isBone) bones[node.name] = node;
      if (node.isSkinnedMesh) {
        node.material = suitOf(own);
        node.castShadow = true;
        node.frustumCulled = false;
      }
    });
    this.group.add(scene);
    scene.updateMatrixWorld(true);
    const at = (name) => bones[name].getWorldPosition(new THREE.Vector3());
    const hang = {};
    for (const side of ["L", "R"]) {
      hang[`arm${side}`] = toHang(at(`arm${side}`), at(`elbow${side}`));
      hang[`elbow${side}`] = toHang(at(`elbow${side}`), at(`hand${side}`));
      hang[`leg${side}`] = toHang(at(`leg${side}`), at(`knee${side}`));
      hang[`knee${side}`] = toHang(at(`knee${side}`), at(`foot${side}`));
    }
    return { bones, hang };
  }

  /** Puts jumper number `i` somewhere, turned some way, in some pose. */
  place(i, position, turn, p) {
    const { bones, hang } = this.people[i];
    const euler = new THREE.Euler();
    const turned = (x, z = 0, y = 0) => new THREE.Quaternion().setFromEuler(euler.set(x, y, z));
    /** Turns a bone as seen from the whole body, and gives back that turn for the next one. */
    const set = (name, parent, whole) => {
      bones[name].quaternion.copy(parent).invert().multiply(whole);
      return whole;
    };
    const none = new THREE.Quaternion();
    bones.root.position.copy(position);
    bones.root.quaternion.copy(turn);
    const spine = set("spine", none, turned(p.spine));
    const chest = set("chest", spine, spine.clone().multiply(turned(p.chest, 0, p.twist)));
    set("neck", chest, chest.clone().multiply(turned(p.neck, 0, p.look)));

    for (const [side, sign, arm, elbow, leg, knee] of [
      ["L", 1, p.armL, p.elbowL, p.legL, p.kneeL],
      ["R", -1, p.armR, p.elbowR, p.legR, p.kneeR],
    ]) {
      const upper = chest.clone().multiply(turned(arm[0], sign * arm[1]));
      // The shoulder follows when the arm goes up.
      const height = DOWN.clone().applyQuaternion(turned(arm[0], sign * arm[1])).y;
      const lift = Math.max(0, height + 0.35) * 0.3;
      const shoulder = set(
        `shoulder${side}`,
        chest,
        chest.clone().multiply(turned(0, sign * lift)),
      );
      const armNow = set(`arm${side}`, shoulder, upper.clone().multiply(hang[`arm${side}`]));
      const lower = upper.clone().multiply(turned(-elbow));
      set(`elbow${side}`, armNow, lower.clone().multiply(hang[`elbow${side}`]));
      bones[`hand${side}`].quaternion.setFromAxisAngle(X, -0.12);
      const thigh = turned(leg[0], sign * leg[1]);
      const legNow = set(`leg${side}`, none, thigh.clone().multiply(hang[`leg${side}`]));
      const shin = thigh.clone().multiply(turned(knee));
      const kneeNow = set(`knee${side}`, legNow, shin.clone().multiply(hang[`knee${side}`]));
      set(`foot${side}`, kneeNow, shin.clone().multiply(turned(p.foot + p[`foot${side}`])));
    }
    bones.root.updateMatrixWorld(true);
    for (const { mesh, bone } of this.gear) mesh.setMatrixAt(i, bones[bone].matrixWorld);
  }

  done() {
    for (const { mesh } of this.gear) mesh.instanceMatrix.needsUpdate = true;
  }
}

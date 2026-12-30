// A person in a flight suit and a helmet, made of simple rounded parts with real joints.
// One skeleton is posed for each jumper in turn, and the parts are drawn as instances, so
// 24 jumpers cost no more draw calls than one.
import * as THREE from "three";

const SUIT = 0xe6e9ee;
const DARK = 0x111317;

/** Turns in radians. x bends forwards and backwards, z lifts sideways. Left and right are the jumper's own. */
export const STAND = {
  spine: 0,
  chest: 0,
  neck: 0,
  armL: [0.05, 0.12],
  armR: [0.05, 0.12],
  elbowL: 0.15,
  elbowR: 0.15,
  legL: [0, 0.04],
  legR: [0, 0.04],
  kneeL: 0.05,
  kneeR: 0.05,
};

export const POSES = {
  stand: STAND,
  ready: pose({
    spine: 0.35,
    neck: -0.3,
    armL: [-0.5, 0.35],
    armR: [0.4, 0.3],
    elbowL: 0.9,
    elbowR: 0.8,
    legL: [-0.5, 0.08],
    legR: [0.25, 0.08],
    kneeL: 0.75,
    kneeR: 0.45,
  }),
  leap: pose({
    spine: 0.1,
    chest: -0.2,
    neck: -0.25,
    armL: [-2.5, 0.5],
    armR: [-2.2, 0.7],
    elbowL: 0.25,
    elbowR: 0.35,
    legL: [-0.9, 0.1],
    legR: [0.75, 0.1],
    kneeL: 0.9,
    kneeR: 0.5,
  }),
  fall: pose({
    spine: -0.22,
    chest: -0.2,
    neck: -0.45,
    armL: [-1.5, 1.25],
    armR: [-1.5, 1.25],
    elbowL: 1.0,
    elbowR: 1.0,
    legL: [0.2, 0.32],
    legR: [0.2, 0.32],
    kneeL: 0.85,
    kneeR: 0.85,
  }),
  dive: pose({
    spine: -0.05,
    chest: -0.05,
    neck: -0.35,
    armL: [0.42, 0.2],
    armR: [0.42, 0.2],
    elbowL: 0.12,
    elbowR: 0.12,
    legL: [0.06, 0.05],
    legR: [0.02, 0.05],
    kneeL: 0.08,
    kneeR: 0.14,
  }),
  pull: pose({
    spine: -0.1,
    chest: -0.1,
    neck: -0.1,
    armL: [-1.5, 1.2],
    armR: [0.15, 0.5],
    elbowL: 0.9,
    elbowR: 1.9,
    legL: [0.15, 0.3],
    legR: [0.15, 0.3],
    kneeL: 0.8,
    kneeR: 0.8,
  }),
  hang: pose({
    spine: 0.05,
    neck: 0.18,
    armL: [-2.75, 0.32],
    armR: [-2.75, 0.32],
    elbowL: 0.55,
    elbowR: 0.55,
    legL: [-0.25, 0.09],
    legR: [-0.05, 0.09],
    kneeL: 0.4,
    kneeR: 0.3,
  }),
  brake: pose({
    spine: 0.12,
    neck: 0.3,
    armL: [-0.7, 0.35],
    armR: [-0.7, 0.35],
    elbowL: 0.9,
    elbowR: 0.9,
    legL: [-0.75, 0.1],
    legR: [-0.6, 0.1],
    kneeL: 0.7,
    kneeR: 0.6,
  }),
  touch: pose({
    spine: 0.4,
    neck: -0.1,
    armL: [-0.6, 0.5],
    armR: [-0.6, 0.5],
    elbowL: 0.7,
    elbowR: 0.7,
    legL: [-1.0, 0.12],
    legR: [-1.0, 0.12],
    kneeL: 1.35,
    kneeR: 1.35,
  }),
  sit: pose({
    spine: 0.04,
    neck: 0.02,
    armL: [-0.75, 0.12],
    armR: [-0.75, 0.12],
    elbowL: 0.95,
    elbowR: 0.95,
    legL: [-1.52, 0.1],
    legR: [-1.52, 0.1],
    kneeL: 1.5,
    kneeR: 1.5,
  }),
  cheer: pose({
    spine: -0.08,
    chest: -0.1,
    neck: -0.2,
    armL: [-2.8, 0.45],
    armR: [-2.8, 0.45],
    elbowL: 0.3,
    elbowR: 0.3,
    legL: [-1.52, 0.1],
    legR: [-1.52, 0.1],
    kneeL: 1.5,
    kneeR: 1.5,
  }),
};

function pose(changes) {
  return { ...STAND, ...changes };
}

const mix = (a, b, t) => a + (b - a) * t;

/** Somewhere between two poses. */
export function blend(a, b, t) {
  const result = {};
  for (const name of Object.keys(STAND)) {
    result[name] = Array.isArray(a[name])
      ? [mix(a[name][0], b[name][0], t), mix(a[name][1], b[name][1], t)]
      : mix(a[name], b[name], t);
  }
  return result;
}

/** Running, as a wave through the whole body. One step is half a turn of `phase`. */
export function running(phase) {
  const swing = Math.sin(phase);
  const bend = (offset) => 0.35 + 1.25 * Math.max(0, Math.sin(phase + offset)) ** 1.5;
  return pose({
    spine: 0.22,
    chest: 0.08 * Math.sin(phase * 2),
    neck: -0.15,
    armL: [0.95 * swing, 0.18],
    armR: [-0.95 * swing, 0.18],
    elbowL: 1.45,
    elbowR: 1.45,
    legL: [-0.95 * swing - 0.15, 0.04],
    legR: [0.95 * swing - 0.15, 0.04],
    kneeL: bend(Math.PI * 0.62 + Math.PI),
    kneeR: bend(Math.PI * 0.62),
  });
}

function joint(parent, x, y, z) {
  const node = new THREE.Object3D();
  node.position.set(x, y, z);
  parent.add(node);
  return node;
}

/** The skeleton, with the hips in the middle. The jumper is 1.72 m tall and looks along +z. */
function buildSkeleton() {
  const root = new THREE.Object3D();
  const spine = joint(root, 0, 0.06, 0);
  const chest = joint(spine, 0, 0.22, 0);
  const neck = joint(chest, 0, 0.3, 0);
  const side = (sign) => {
    const arm = joint(chest, sign * 0.21, 0.21, 0);
    const elbow = joint(arm, 0, -0.29, 0);
    const leg = joint(root, sign * 0.1, -0.02, 0);
    const knee = joint(leg, 0, -0.43, 0);
    return { arm, elbow, leg, knee };
  };
  return { root, spine, chest, neck, left: side(1), right: side(-1) };
}

const capsule = (radius, length, detail) =>
  new THREE.CapsuleGeometry(radius, length, detail, detail * 2);

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const at = (geometry, x, y, z) => geometry.translate(x, y, z);

/** What hangs on each joint: shape, where on the joint, and which colour. */
function partsFor(bones, detail) {
  const limb = (bone, radius, length, colour) => ({
    bone,
    geometry: at(capsule(radius, length, detail), 0, -length / 2 - radius * 0.4, 0),
    colour,
  });
  const both = (make) => [make(bones.left), make(bones.right)];
  return [
    {
      bone: bones.root,
      geometry: at(capsule(0.135, 0.06, detail).rotateZ(Math.PI / 2), 0, 0, 0),
      colour: SUIT,
    },
    {
      bone: bones.spine,
      geometry: at(capsule(0.13, 0.16, detail).scale(1.12, 1, 0.86), 0, 0.12, 0),
      colour: SUIT,
    },
    {
      bone: bones.chest,
      geometry: at(capsule(0.155, 0.15, detail).scale(1.18, 1, 0.84), 0, 0.12, 0),
      colour: SUIT,
    },
    // The straps and the parachute bag carry the jumper's own colour, and so does the helmet.
    { bone: bones.chest, geometry: at(box(0.27, 0.4, 0.11), 0, 0.04, -0.165), colour: "own" },
    { bone: bones.chest, geometry: at(box(0.055, 0.36, 0.05), 0.09, 0.1, 0.125), colour: "own" },
    { bone: bones.chest, geometry: at(box(0.055, 0.36, 0.05), -0.09, 0.1, 0.125), colour: "own" },
    {
      bone: bones.neck,
      geometry: at(
        new THREE.SphereGeometry(0.145, detail * 3, detail * 2).scale(0.95, 1.08, 1.06),
        0,
        0.13,
        0,
      ),
      colour: "own",
    },
    {
      bone: bones.neck,
      geometry: at(
        new THREE.SphereGeometry(0.132, detail * 3, detail * 2).scale(0.9, 0.62, 0.92),
        0,
        0.125,
        0.046,
      ),
      colour: DARK,
      shiny: true,
    },
    ...both(({ arm }) => limb(arm, 0.063, 0.2, "own")),
    ...both(({ elbow }) => limb(elbow, 0.052, 0.19, SUIT)),
    ...both(({ elbow }) => ({
      bone: elbow,
      geometry: at(capsule(0.052, 0.05, detail), 0, -0.3, 0.01),
      colour: DARK,
    })),
    ...both(({ leg }) => limb(leg, 0.088, 0.3, SUIT)),
    ...both(({ knee }) => limb(knee, 0.066, 0.3, SUIT)),
    ...both(({ knee }) => ({
      bone: knee,
      geometry: at(capsule(0.06, 0.14, detail).rotateX(Math.PI / 2), 0, -0.42, 0.055),
      colour: DARK,
    })),
  ];
}

export class Crowd {
  constructor(colours, detail) {
    this.group = new THREE.Group();
    this.bones = buildSkeleton();
    this.meshes = partsFor(this.bones, detail).map(({ bone, geometry, colour, shiny }) => {
      const material = new THREE.MeshStandardMaterial({
        color: colour === "own" ? 0xffffff : colour,
        roughness: shiny ? 0.12 : 0.72,
        metalness: shiny ? 0.5 : 0,
      });
      const mesh = new THREE.InstancedMesh(geometry, material, colours.length);
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      if (colour === "own") colours.forEach((own, i) => mesh.setColorAt(i, own));
      this.group.add(mesh);
      return { mesh, bone };
    });
  }

  /** Puts jumper number `i` somewhere, turned some way, in some pose. */
  place(i, position, turn, p) {
    const { root, spine, chest, neck, left, right } = this.bones;
    root.position.copy(position);
    root.quaternion.copy(turn);
    spine.rotation.x = p.spine;
    chest.rotation.x = p.chest;
    neck.rotation.x = p.neck;
    left.arm.rotation.set(p.armL[0], 0, p.armL[1]);
    right.arm.rotation.set(p.armR[0], 0, -p.armR[1]);
    left.elbow.rotation.x = -p.elbowL;
    right.elbow.rotation.x = -p.elbowR;
    left.leg.rotation.set(p.legL[0], 0, p.legL[1]);
    right.leg.rotation.set(p.legR[0], 0, -p.legR[1]);
    left.knee.rotation.x = p.kneeL;
    right.knee.rotation.x = p.kneeR;
    root.updateMatrixWorld(true);
    for (const { mesh, bone } of this.meshes) mesh.setMatrixAt(i, bone.matrixWorld);
  }

  done() {
    for (const { mesh } of this.meshes) mesh.instanceMatrix.needsUpdate = true;
  }
}

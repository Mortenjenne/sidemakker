// The class in the air: a real body in a flight suit, with a helmet and a parachute bag. The model says
// how the bones sit, and the poses say how the joints turn. Here the one is turned into the other.
import * as THREE from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import type { Bend, Body } from "../movement/poses";
import { gear } from "./helmet";
import { suitOf } from "./suit";

type Side = "L" | "R";
/** Left and right, and which way is out. */
const SIDES = [
  ["L", 1],
  ["R", -1],
] as const;
const DOWN = new THREE.Vector3(0, -1, 0);
const X = new THREE.Vector3(1, 0, 0);
const NONE = new THREE.Quaternion();

class Person {
  readonly #bones = new Map<string, THREE.Bone>();
  /** The turns that take each limb from how the model holds it to straight down. */
  readonly #hang = new Map<string, THREE.Quaternion>();
  readonly figure: THREE.Object3D;

  constructor(model: THREE.Object3D, own: THREE.Color) {
    this.figure = clone(model);
    this.figure.traverse((node) => {
      if (node instanceof THREE.Bone) this.#bones.set(node.name, node);
      if (!(node instanceof THREE.SkinnedMesh)) return;
      node.material = suitOf(own);
      node.castShadow = true;
      node.frustumCulled = false;
    });
    this.figure.updateMatrixWorld(true);
    for (const [side] of SIDES)
      for (const [limb, next] of [
        ["arm", "elbow"],
        ["elbow", "hand"],
        ["leg", "knee"],
        ["knee", "foot"],
      ]) {
        const [from, to] = [`${limb}${side}`, `${next}${side}`].map((name) =>
          this.bone(name).getWorldPosition(new THREE.Vector3()),
        );
        const along = to!.sub(from!).normalize();
        this.#hang.set(`${limb}${side}`, new THREE.Quaternion().setFromUnitVectors(along, DOWN));
      }
  }

  bone(name: string) {
    const bone = this.#bones.get(name);
    if (!bone) throw new Error(`The model has no bone called ${name}`);
    return bone;
  }

  /** Turns a bone as seen from the whole body, and gives back that turn for the next one. */
  #turn(name: string, parent: THREE.Quaternion, whole: THREE.Quaternion) {
    this.bone(name).quaternion.copy(parent).invert().multiply(whole);
    return whole;
  }

  /** The same for an arm or a leg, which is told as if it hung straight down. */
  #turnLimb(name: string, parent: THREE.Quaternion, whole: THREE.Quaternion) {
    return this.#turn(name, parent, whole.clone().multiply(this.#hang.get(name)!));
  }

  /** Puts them somewhere, turned some way, in some pose. */
  place(position: THREE.Vector3, turn: THREE.Quaternion, body: Body) {
    const root = this.bone("root");
    root.position.copy(position);
    root.quaternion.copy(turn);
    const spine = this.#turn("spine", NONE, turned(body.spine));
    const upper = spine.clone().multiply(turned(body.chest, 0, body.twist));
    const chest = this.#turn("chest", spine, upper);
    this.#turn("neck", chest, chest.clone().multiply(turned(body.neck, 0, body.look)));
    for (const [side, out] of SIDES) {
      this.#holdArm(side, out, chest, body);
      this.#holdLeg(side, out, body);
    }
    root.updateMatrixWorld(true);
  }

  #holdArm(side: Side, out: number, chest: THREE.Quaternion, body: Body) {
    const arm = aside(body[`arm${side}`], out);
    const upper = chest.clone().multiply(arm);
    // The shoulder follows when the arm goes up.
    const height = DOWN.clone().applyQuaternion(arm).y;
    const lift = chest.clone().multiply(turned(0, out * Math.max(0, height + 0.35) * 0.3));
    const shoulder = this.#turn(`shoulder${side}`, chest, lift);
    const armNow = this.#turnLimb(`arm${side}`, shoulder, upper);
    const lower = upper.clone().multiply(turned(-body[`elbow${side}`]));
    this.#turnLimb(`elbow${side}`, armNow, lower);
    this.bone(`hand${side}`).quaternion.setFromAxisAngle(X, -0.12);
  }

  #holdLeg(side: Side, out: number, body: Body) {
    const thigh = aside(body[`leg${side}`], out);
    const legNow = this.#turnLimb(`leg${side}`, NONE, thigh);
    const shin = thigh.clone().multiply(turned(body[`knee${side}`]));
    const kneeNow = this.#turnLimb(`knee${side}`, legNow, shin);
    const foot = turned(body.foot + body[`foot${side}`]);
    this.#turn(`foot${side}`, kneeNow, shin.clone().multiply(foot));
  }
}

const turned = (x: number, z = 0, y = 0) =>
  new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
const aside = ([forwards, out]: Bend, sign: number) => turned(forwards, sign * out);

export class Crowd {
  readonly group = new THREE.Group();
  readonly #people: readonly Person[];
  /** It is stiff, so each thing is drawn in one go for the whole class. */
  readonly #gear: readonly { mesh: THREE.InstancedMesh; bone: string }[];

  constructor(model: THREE.Object3D, colours: readonly THREE.Color[], detail: number) {
    this.#people = colours.map((own) => new Person(model, own));
    this.group.add(...this.#people.map(({ figure }) => figure));
    this.#gear = gear(detail).map(({ bone, shape, own, material }) => {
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

  /** Puts jumper number `i` somewhere, turned some way, in some pose. */
  place(i: number, position: THREE.Vector3, turn: THREE.Quaternion, body: Body) {
    const person = this.#people[i]!;
    person.place(position, turn, body);
    for (const { mesh, bone } of this.#gear) mesh.setMatrixAt(i, person.bone(bone).matrixWorld);
  }

  done() {
    for (const { mesh } of this.#gear) mesh.instanceMatrix.needsUpdate = true;
  }
}

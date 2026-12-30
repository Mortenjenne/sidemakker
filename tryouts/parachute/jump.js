// Where every jumper is, which way they are turned and what their body does, at any time.
// It depends on nothing but the time, so the show can start anywhere and always looks the same.
import * as THREE from "three";
import { POSES, blend, running } from "./figure.js";
import { LINES } from "./gear.js";
import { SEAT_HEIGHT, seatOf } from "./room.js";

const HEIGHT = 380;
const SPEED = 42;
const FIRST_JUMP = 5.5;
const HIPS = 0.93;
const SITTING = SEAT_HEIGHT + 0.1;

export const TIMES = { door: [1.1, 3.1], lamp: [3.3, 3.9] };

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (n) => Math.min(1, Math.max(0, n));
/** From 0 to 1 between two times, soft at both ends. */
export const ease = (t, from, to) => {
  const s = clamp((t - from) / (to - from));
  return s * s * (3 - 2 * s);
};

/** The plane's floor under the door. */
export const planeAt = (t) => V((t - 12.6) * SPEED, HEIGHT + Math.sin(t * 0.9) * 0.15, 0);

/** A smooth way from one place and speed to another. */
function way(p0, v0, p1, v1, seconds, t) {
  const s = clamp(t / seconds);
  const s2 = s * s;
  const s3 = s2 * s;
  return V(0, 0, 0)
    .addScaledVector(p0, 2 * s3 - 3 * s2 + 1)
    .addScaledVector(v0, (s3 - 2 * s2 + s) * seconds)
    .addScaledVector(p1, -2 * s3 + 3 * s2)
    .addScaledVector(v1, (s3 - s2) * seconds);
}

/** Turned so the head points along `head` and the face along `face`. */
function facing(head, face) {
  const up = head.clone().normalize();
  const side = up.clone().cross(face).normalize();
  const front = side.clone().cross(up);
  return new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(side, up, front),
  );
}

const UP = V(0, 1, 0);

export class Jump {
  constructor(i) {
    this.i = i;
    const pair = Math.floor(i / 2);
    this.exit = FIRST_JUMP + i * 0.3;
    // The last ones dive faster and catch up, so the whole class falls together before they open.
    this.open = 14 + i * 0.13;
    this.land = 29 + pair * 1.75 + (i % 2) * 0.55;

    this.p0 = planeAt(this.exit).add(V(0, HIPS, 1.3));
    const round = i * 2.4 + 0.6;
    const out = i === 0 ? 0 : 6.5 + i * 0.95;
    // Over the lake, a little west of the school.
    this.p1 = V(Math.cos(round) * out - 48, 146 + (i % 5) * 2.2, Math.sin(round) * out - 78);
    // Then they spread out, so there is room for the parachutes.
    this.p2 = this.p1
      .clone()
      .add(V(5 + Math.cos(round) * out * 0.35, -45, 3 + Math.sin(round) * out * 0.35));
    this.seat = seatOf(i).setY(SITTING);
    // They come in from each their own side, so two parachutes over one table never touch.
    this.gate = this.seat.clone().add(V(i % 2 ? 2.3 : -2.3, 8.2, 1.6));
    this.round = Math.atan2(this.p2.z - this.gate.z, this.p2.x - this.gate.x);
    this.radius = Math.hypot(this.p2.z - this.gate.z, this.p2.x - this.gate.x);
  }

  #inPlane(t) {
    // The line moves up as the ones in front jump.
    const left = this.exit - t;
    const place = Math.max(0, (left - 1.25) / 0.3);
    const run = ease(t, this.exit - 1.25, this.exit);
    const steps = clamp((t - this.exit + 1.25) / 1.25);
    const local = V(-1.75 - Math.min(place, 4) * 0.58, HIPS, -0.25);
    if (steps > 0) {
      local.x = THREE.MathUtils.lerp(-1.75, 0, 1 - (1 - steps) ** 1.7);
      local.z = THREE.MathUtils.lerp(-0.25, 1.3, steps ** 2.6);
    }
    const heading = Math.PI / 2 - ease(steps, 0.35, 1) * 1.05;
    const breathing = blend(
      POSES.stand,
      POSES.ready,
      0.25 + 0.12 * Math.sin(t * 2 + this.i) + ease(t, 3.3, 4),
    );
    const body =
      steps > 0
        ? blend(breathing, running(steps * 13 + this.i), Math.min(1, steps * 5))
        : breathing;
    if (steps > 0) local.y += Math.abs(Math.sin(steps * 13)) * 0.05 - 0.05;
    return {
      position: planeAt(t).add(local),
      turn: new THREE.Quaternion().setFromAxisAngle(UP, heading),
      body: blend(body, POSES.leap, ease(run, 0.86, 1)),
      canopy: 0,
      hidden: place > 4.6,
    };
  }

  #dive(t) {
    const since = t - this.exit;
    const position = way(
      this.p0,
      V(SPEED, 2.5, 7),
      this.p1,
      V(5, -44, 4),
      this.open - this.exit,
      since,
    );
    const ahead = way(
      this.p0,
      V(SPEED, 2.5, 7),
      this.p1,
      V(5, -44, 4),
      this.open - this.exit,
      since + 0.05,
    );
    const speed = ahead.sub(position).normalize();
    const flat = V(speed.x, 0, speed.z).normalize();

    const jumping = facing(UP, V(0.55, 0, 0.84));
    const falling = facing(V(flat.x, 0.12, flat.z), V(0, -1, 0));
    const roll = new THREE.Quaternion().setFromAxisAngle(
      UP,
      Math.sin(t * 0.8 + this.i * 1.3) * 0.5 +
        ease(since, 3.4, 5) * Math.PI * 2 * (this.i % 4 === 0),
    );
    const diving = facing(speed.clone().addScaledVector(flat, 0.18), flat).multiply(roll);
    const turn = jumping
      .slerp(falling, ease(since, 0.15, 1.15))
      .slerp(diving, ease(since, 1.7, 2.9));

    let body = blend(POSES.leap, POSES.fall, ease(since, 0.35, 1.1));
    body = blend(body, POSES.dive, ease(since, 1.8, 2.9));
    body = blend(body, POSES.pull, ease(t, this.open - 0.85, this.open - 0.1));
    // The wind tugs at arms and legs.
    const tug = (n) => Math.sin(t * (17 + n * 3.1) + this.i * 2 + n) * 0.035;
    body.armL[1] += tug(1);
    body.armR[1] += tug(2);
    body.kneeL += tug(3) * 1.6;
    body.kneeR += tug(4) * 1.6;
    body.legL[0] += tug(5);
    return {
      position,
      turn: turn.slerp(facing(flat, V(0, -1, 0)), ease(t, this.open - 1, this.open)),
      body,
      canopy: 0,
    };
  }

  #heading(t) {
    const a = this.#glideAt(t);
    const b = this.#glideAt(t + 0.1);
    return b.sub(a).setY(0).normalize();
  }

  #glideAt(t) {
    const from = this.open + 1.6;
    const to = this.land - 3.4;
    const s = clamp((t - from) / (to - from));
    const left = 1 - ease(s, 0, 1);
    const angle = this.round + (this.i % 2 ? -1 : 1) * 2.6 * (1 - left);
    const radius = this.radius * left;
    const height = way(
      V(0, this.p2.y, 0),
      V(0, -15, 0),
      V(0, this.gate.y, 0),
      V(0, -2.4, 0),
      to - from,
      t - from,
    ).y;
    return V(
      this.gate.x + Math.cos(angle) * radius,
      height,
      this.gate.z + Math.sin(angle) * radius,
    );
  }

  #underCanopy(t) {
    const since = t - this.open;
    let position;
    if (since < 1.6) position = way(this.p1, V(5, -44, 4), this.p2, V(2, -15, 1), 1.6, since);
    else if (t < this.land - 3.4) position = this.#glideAt(t);
    else
      position = way(
        this.gate,
        V(this.i % 2 ? -0.7 : 0.7, -2.4, -0.3),
        this.seat,
        V(0, -0.5, 0),
        3.4,
        t - this.land + 3.4,
      );

    const glide = Math.max(this.open + 1.7, Math.min(t, this.land - 3.7));
    const heading = this.#heading(glide);
    const home = ease(t, this.land - 4.6, this.land - 2.2);
    const face = heading.lerp(V(0, 0, -1), home).normalize();
    const upright = facing(UP, face);

    // The jolt: from head first to hanging, swinging past and back again.
    const swing =
      Math.exp(-since * 1.25) * Math.cos(since * 3.6) * 0.95 +
      Math.sin(t * 1.5 + this.i) * 0.05 * (1 - home);
    const lean = (this.i % 2 ? -1 : 1) * 0.3 * ease(t, this.open + 2, this.open + 5) * (1 - home);
    const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(-swing, 0, lean));
    const flatOut = facing(face, V(0, -1, 0));
    const turn = flatOut.slerp(upright.clone().multiply(tilt), ease(since, 0, 0.75));

    let body = blend(POSES.pull, POSES.hang, ease(since, 0.35, 1.5));
    body.legL[0] += Math.sin(t * 1.5 + this.i) * 0.12 - swing * 0.5;
    body.legR[0] += Math.sin(t * 1.5 + this.i + 0.5) * 0.12 - swing * 0.5;
    body = blend(body, POSES.brake, ease(t, this.land - 3.2, this.land - 1.8));
    body = blend(body, POSES.sit, ease(t, this.land - 1.1, this.land - 0.05));

    const out = ease(since, 0.05, 0.95);
    const pop =
      since > 0.5 ? 1 + Math.exp(-(since - 0.5) * 3) * Math.sin((since - 0.5) * 9) * 0.12 : 1;
    const packed = ease(t, this.land - 1.5, this.land - 0.35);
    return {
      position,
      turn,
      body,
      canopy: out * pop * (1 - packed),
      canopyTurn: upright
        .clone()
        .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-swing * 0.25, 0, lean))),
    };
  }

  #seated(t, everyone) {
    const since = t - this.land;
    // The chair gives a little under the weight.
    const give = Math.exp(-since * 5) * Math.sin(since * 14) * 0.035;
    const happy = Math.max(
      ease(since, 0.35, 0.8) * (1 - ease(since, 1.5, 2.2)),
      ease(t, everyone, everyone + 0.5) * (1 - ease(t, everyone + 5, everyone + 5.9)),
    );
    const body = blend(POSES.sit, POSES.cheer, happy);
    if (happy > 0) {
      body.armL[1] += Math.sin(t * 9 + this.i) * 0.16 * happy;
      body.armR[1] += Math.sin(t * 9 + this.i + 1) * 0.16 * happy;
    }
    body.neck += Math.sin(t * 0.8 + this.i * 1.7) * 0.05;
    return {
      position: this.seat.clone().setY(SITTING - give),
      turn: facing(UP, V(0, 0, -1)),
      body,
      canopy: 0,
    };
  }

  at(t, everyone = Infinity) {
    if (t < this.exit) return this.#inPlane(t);
    if (t < this.open) return this.#dive(t);
    if (t < this.land) return this.#underCanopy(t);
    return this.#seated(t, everyone);
  }
}

/** The canopy's middle, above the shoulders of someone who hangs in it. */
export function canopyOver({ position, canopyTurn }, open) {
  const above = V(0, 0.32 + LINES * (0.45 + 0.55 * Math.min(1, open)), 0);
  return position.clone().add(above.applyQuaternion(canopyTurn));
}

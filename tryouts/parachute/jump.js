// Where every jumper is, which way they are turned and what their body does, at any time.
// It depends on nothing but the time, so the show can start anywhere and always looks the same.
import * as THREE from "three";
import { POSES, blend, hipsOver, running, waiting } from "./figure.js";
import { LINES } from "./gear.js";
import { SEAT_HEIGHT, seatOf } from "./room.js";

const HEIGHT = 380;
const SPEED = 42;
const FIRST_JUMP = 8.2;
/** How fast they run down the ramp, and how long one step is. */
const RUN = 5.4;
const STEP = 1.2;
const HIPS = 0.93;
const SITTING = SEAT_HEIGHT + 0.1;

export const TIMES = { door: [3, 6], lamp: [6.2, 6.7] };

/** Inside the plane: where the first two stand, and where the ramp begins and ends. */
export const CABIN = { first: -5, gap: 0.68, side: 0.8, hinge: -6.2, edge: -10.4, slope: 0.14 };
const floorAt = (x) => Math.min(0, (x - CABIN.hinge) * CABIN.slope);

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (n) => Math.min(1, Math.max(0, n));
/** From 0 to 1 between two times, soft at both ends. */
export const ease = (t, from, to) => {
  const s = clamp((t - from) / (to - from));
  return s * s * (3 - 2 * s);
};

/** The middle of the plane's floor. */
export const planeAt = (t) => V((t - 15.6) * SPEED, HEIGHT + Math.sin(t * 0.9) * 0.15, 0);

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
/** How everyone falls when they have caught up, and from when. */
const FALLING = V(5, -44, 4);
const TOGETHER = 14;
/** The ramp is at the back of the plane. */
const BACK = V(-1, 0, 0);

export class Jump {
  constructor(i) {
    this.i = i;
    const pair = Math.floor(i / 2);
    this.exit = FIRST_JUMP + pair * 0.3 + (i % 2) * 0.08;
    // The last ones dive faster and catch up, so the whole class falls together before they open.
    this.open = 17 + i * 0.045;
    this.land = 32 + pair * 1.75 + (i % 2) * 0.55;

    this.stand = V(CABIN.first + pair * CABIN.gap, 0, (i % 2 ? 1 : -1) * CABIN.side);
    this.p0 = planeAt(this.exit).add(V(CABIN.edge, floorAt(CABIN.edge) + HIPS, this.stand.z * 0.8));
    this.v0 = V(SPEED - RUN, 1.5, (i % 2 ? 1 : -1) * 1.4);
    const round = i * 2.4 + 0.6;
    const out = i === 0 ? 0 : 3 + i * 0.4;
    // Over the lake, a little west of the school.
    this.p1 = V(Math.cos(round) * out - 48, 140 + ((i * 7) % 24) * 0.7, Math.sin(round) * out - 78);
    const near = i === 0 ? 0 : 2.2 + i * 0.3;
    this.side = V(
      Math.cos(round) * near - 63,
      140 + 44 * 3 + ((i * 7) % 24) * 0.4,
      Math.sin(round) * near - 90,
    );
    // Then they spread out, so there is room for the parachutes.
    this.p2 = this.p1
      .clone()
      .add(V(5 + Math.cos(round) * out * 1.3, -45, 3 + Math.sin(round) * out * 1.3));
    this.seat = seatOf(i).setY(SITTING);
    // They come in from each their own side, so two parachutes over one table never touch.
    this.gate = this.seat.clone().add(V(i % 2 ? 2.3 : -2.3, 8.2, 1.6));
    this.round = Math.atan2(this.p2.z - this.gate.z, this.p2.x - this.gate.x);
    this.radius = Math.hypot(this.p2.z - this.gate.z, this.p2.x - this.gate.x);
  }

  #inPlane(t) {
    // They stand still, and then run so that they reach the end of the ramp exactly when they jump.
    const long = this.stand.x - CABIN.edge;
    const soft = 0.3;
    const ahead = (long - RUN * (this.exit - t)) / soft;
    const gone = ahead > 30 ? ahead * soft : Math.log1p(Math.exp(ahead)) * soft;
    const pace = 1 / (1 + Math.exp(-ahead));
    const x = this.stand.x - Math.min(gone, long);
    // The feet follow the way they have run, so they never slide.
    const run = running((gone / STEP) * Math.PI + (this.i % 2) * Math.PI);
    let body = blend(waiting(t, this.i), POSES.ready, 0.55 * ease(t, 6, 7) * (1 - pace));
    body = blend(body, run, ease(pace, 0.02, 0.75));
    const push = ease(t, this.exit - 0.2, this.exit - 0.06);
    body = blend(body, POSES.push, push);
    body = blend(body, POSES.leap, ease(t, this.exit - 0.07, this.exit + 0.16));
    // In the air for a moment in every step.
    const lift = 0.045 * pace * (1 - push) * (1 - Math.cos((gone / STEP) * Math.PI * 2)) * 0.5;
    const shake = Math.sin(t * 7.3) * 0.006 + Math.sin(t * 11.9) * 0.004;
    const sway = Math.sin(t * 1.1 + 0.4) * 0.025;
    const lean = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), sway * (1 - pace));
    const near = this.stand.z * (1 - 0.2 * ease(x, CABIN.first, CABIN.edge));
    const hips = THREE.MathUtils.lerp(
      hipsOver(body) + lift,
      HIPS,
      ease(t, this.exit - 0.1, this.exit),
    );
    return {
      position: planeAt(t).add(V(x, floorAt(x) + hips + shake * (1 - pace), near)),
      turn: lean.multiply(facing(UP, BACK)),
      body,
      canopy: 0,
    };
  }

  /** First everyone catches up with the first ones, and then they fall side by side. */
  #fallAt(t) {
    return t < TOGETHER
      ? way(this.p0, this.v0, this.side, FALLING, TOGETHER - this.exit, t - this.exit)
      : way(this.side, FALLING, this.p1, FALLING, this.open - TOGETHER, t - TOGETHER);
  }

  #dive(t) {
    const since = t - this.exit;
    const position = this.#fallAt(t);
    // One long roll forwards: out over the edge, flat on the air, and on until the head points down.
    // They turn halfway around themselves on the way, so that they look down when they open.
    const pull = ease(t, this.open - 1.1, this.open);
    const over = ease(since, 0, 1.1) * 0.5 + ease(since, 1.4, 2.9) * 0.43 + pull * 0.57;
    const steady = ease(since, 1.2, 2.6) * (1 - ease(t, this.open - 1.3, this.open - 0.2));
    const roll =
      ease(since, 2.7, 4.5) * Math.PI * (this.i % 4 === 0 ? 3 : 1) +
      Math.sin(t * 0.8 + this.i * 1.3) * 0.5 * steady;
    const turn = new THREE.Quaternion()
      .setFromAxisAngle(V(0, 0, 1), over * Math.PI)
      .multiply(facing(UP, BACK))
      .multiply(new THREE.Quaternion().setFromAxisAngle(UP, roll));

    let body = blend(
      blend(POSES.push, POSES.leap, ease(since, -0.07, 0.16)),
      POSES.fall,
      ease(since, 0.3, 1.1),
    );
    body = blend(body, POSES.dive, ease(since, 1.8, 2.9));
    body = blend(body, POSES.pull, ease(t, this.open - 0.85, this.open - 0.1));
    // The wind tugs at arms and legs.
    const windy = ease(since, 0, 0.4) * (1 - ease(t, this.open - 0.5, this.open));
    const tug = (n) => Math.sin(t * (17 + n * 3.1) + this.i * 2 + n) * 0.035 * windy;
    body.armL[1] += tug(1);
    body.armR[1] += tug(2);
    body.kneeL += tug(3) * 1.6;
    body.kneeR += tug(4) * 1.6;
    body.legL[0] += tug(5);
    return {
      position,
      turn,
      body,
      canopy: 0,
    };
  }

  /** Around which side of the school they are while they glide, as an angle that never jumps. */
  #sideAt(t) {
    const s = ease(t, this.open + 1.6, this.land - 3.4);
    return this.round + (this.i % 2 ? -1 : 1) * 2.6 * s;
  }

  /** The way from the one who glides and in towards the school. */
  inwards(t) {
    const angle = this.#sideAt(t);
    return V(-Math.cos(angle), 0, -Math.sin(angle));
  }

  /** Which way they glide, as an angle that never jumps either. */
  #headingAt(t) {
    const step = this.#glideAt(t + 0.1).sub(this.#glideAt(t));
    const side = this.#sideAt(t);
    const whole = Math.PI * 2;
    const ahead = (((Math.atan2(step.z, step.x) - side) % whole) + whole) % whole;
    return side + (this.i % 2 ? ahead - whole : ahead);
  }

  /** From how they lie when they open, along the glide, and at last towards the board. */
  #faceAt(t) {
    const whole = Math.PI * 2;
    const [first, final] = [this.open + 1.7, this.land - 3.7];
    const start = whole * Math.round(this.#headingAt(first) / whole);
    const last = this.#headingAt(final);
    const board = whole * Math.round((last + Math.PI / 2) / whole) - Math.PI / 2;
    const glide = this.#headingAt(Math.min(final, Math.max(first, t)));
    let angle = THREE.MathUtils.lerp(start, glide, ease(t, this.open + 0.2, this.open + 3));
    angle = THREE.MathUtils.lerp(angle, board, ease(t, this.land - 5.4, this.land - 2.2));
    return V(Math.cos(angle), 0, Math.sin(angle));
  }

  #glideAt(t) {
    const from = this.open + 1.6;
    const to = this.land - 3.4;
    const s = clamp((t - from) / (to - from));
    const left = 1 - ease(s, 0, 1);
    const angle = this.#sideAt(t);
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
    if (since < 1.6) position = way(this.p1, FALLING, this.p2, V(2, -15, 1), 1.6, since);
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

    const home = ease(t, this.land - 4.6, this.land - 2.2);
    const face = this.#faceAt(t);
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
    const loose = ease(since, 0, 0.6);
    body.legL[0] += (Math.sin(t * 1.5 + this.i) * 0.12 - swing * 0.5) * loose;
    body.legR[0] += (Math.sin(t * 1.5 + this.i + 0.5) * 0.12 - swing * 0.5) * loose;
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

  at(t, everyone = 1e6) {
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

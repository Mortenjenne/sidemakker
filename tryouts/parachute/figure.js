// How a body is held: every joint in every pose, and running.

/** Turns in radians. x bends forwards and backwards, z lifts sideways. Left and right are the jumper's own. */
export const STAND = {
  spine: 0,
  /** The upper body and the head turned to the side. */
  twist: 0,
  look: 0,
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
  /** How far the toes point down, both, and then each. */
  foot: 0,
  footL: 0,
  footR: 0,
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
  push: pose({
    foot: 0.25,
    spine: 0.5,
    neck: -0.4,
    armL: [0.9, 0.3],
    armR: [0.9, 0.3],
    elbowL: 0.5,
    elbowR: 0.5,
    legL: [-0.9, 0.06],
    legR: [0.1, 0.06],
    kneeL: 1.25,
    kneeR: 0.6,
  }),
  leap: pose({
    foot: 0.5,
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
    foot: 0.7,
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
    foot: 1.0,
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
    foot: 0.7,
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
    foot: 0.55,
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
    foot: 0.15,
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

/** One leg, at its place in the step. */
const leg = (at) => {
  const s = Math.sin(at);
  const swinging = Math.max(0, Math.cos(at + 0.35));
  return {
    thigh: -0.72 * s - 0.2,
    knee: 0.22 + 1.45 * swinging ** 1.4 + 0.12 * Math.max(0, -Math.cos(at)),
    foot: 0.55 * Math.max(0, -Math.sin(at + 0.3)) - 0.12 * Math.max(0, s),
  };
};

/**
 * Running, as a wave through the whole body. One step is half a turn of `phase`. A knee bends the
 * most while its leg swings forwards, and the foot pushes off when the leg is furthest back.
 */
export function running(phase) {
  const [left, right] = [leg(phase), leg(phase + Math.PI)];
  const swing = Math.sin(phase + 0.15);
  return pose({
    spine: 0.2,
    chest: 0.05,
    neck: -0.18,
    twist: 0.2 * swing,
    look: -0.18 * swing,
    armL: [0.75 * swing - 0.05, 0.16],
    armR: [-0.75 * swing - 0.05, 0.16],
    elbowL: 1.5 - 0.25 * swing,
    elbowR: 1.5 + 0.25 * swing,
    legL: [left.thigh, 0.03],
    legR: [right.thigh, 0.03],
    kneeL: left.knee,
    kneeR: right.knee,
    footL: left.foot,
    footR: right.foot,
  });
}

/** Standing in a plane that shakes: weight from foot to foot, breath, and a look at a friend. */
export function waiting(t, i) {
  const own = i * 2.39;
  const slow = Math.sin(t * 0.9 + own);
  const shake = Math.sin(t * 5.3 + own * 3) * 0.6 + Math.sin(t * 8.1 + own) * 0.4;
  const glance = Math.max(0, Math.sin(t * 0.55 + own * 1.7)) ** 3;
  const side = i % 2 ? 1 : -1;
  return pose({
    spine: 0.05 + 0.02 * slow,
    chest: 0.03 * Math.sin(t * 1.7 + own),
    neck: 0.05 - 0.05 * slow,
    twist: 0.08 * slow,
    look: side * glance * 0.85,
    // Thumbs behind the straps.
    armL: [0.16 + 0.03 * shake, 0.3],
    armR: [0.16 - 0.03 * shake, 0.3],
    elbowL: 2.05 + 0.04 * slow,
    elbowR: 2.05 - 0.04 * slow,
    legL: [-0.12 - 0.05 * slow, 0.1],
    legR: [-0.12 + 0.05 * slow, 0.1],
    kneeL: 0.24 + 0.1 * slow + 0.02 * shake,
    kneeR: 0.24 - 0.1 * slow + 0.02 * shake,
    footL: 0.12,
    footR: 0.12,
  });
}

const [THIGH, SHIN, ANKLE] = [0.42, 0.42, 0.09];
const reach = ([thigh], knee) => THIGH * Math.cos(thigh) + SHIN * Math.cos(thigh + knee);
/** How high the hips are when the lowest foot stands on the floor. */
export function hipsOver(p) {
  return ANKLE + Math.max(reach(p.legL, p.kneeL), reach(p.legR, p.kneeR));
}

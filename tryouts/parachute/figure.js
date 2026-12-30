// How a body is held: every joint in every pose, and running.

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
  /** How far the toes point down. */
  foot: 0,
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

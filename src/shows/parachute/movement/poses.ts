// How a body is held: every joint in every pose.

/** How far an arm or a leg is turned: forwards and backwards, and lifted out to the side. */
export type Bend = [forwards: number, out: number];

/**
 * Turns in radians. A positive one bends forwards or lifts to the side. Left and right are the
 * jumper's own.
 */
export type Body = {
  spine: number;
  /** The upper body and the head turned to the side. */
  twist: number;
  look: number;
  chest: number;
  neck: number;
  armL: Bend;
  armR: Bend;
  elbowL: number;
  elbowR: number;
  legL: Bend;
  legR: Bend;
  kneeL: number;
  kneeR: number;
  /** How far the toes point down, both, and then each. */
  foot: number;
  footL: number;
  footR: number;
};

const STAND: Body = {
  spine: 0,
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

/** Standing, apart from what is given. */
export const pose = (changes: Partial<Body>): Body => ({ ...STAND, ...changes });

export const POSES = {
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

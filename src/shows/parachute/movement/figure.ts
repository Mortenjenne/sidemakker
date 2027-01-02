// How a body moves: from one pose to another, running and waiting.
import { pose, type Bend, type Body } from "./poses";

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixed = (a: Bend, b: Bend, t: number): Bend => [mix(a[0], b[0], t), mix(a[1], b[1], t)];

/** Somewhere between two poses. */
export const blend = (a: Body, b: Body, t: number): Body => ({
  spine: mix(a.spine, b.spine, t),
  twist: mix(a.twist, b.twist, t),
  look: mix(a.look, b.look, t),
  chest: mix(a.chest, b.chest, t),
  neck: mix(a.neck, b.neck, t),
  armL: mixed(a.armL, b.armL, t),
  armR: mixed(a.armR, b.armR, t),
  elbowL: mix(a.elbowL, b.elbowL, t),
  elbowR: mix(a.elbowR, b.elbowR, t),
  legL: mixed(a.legL, b.legL, t),
  legR: mixed(a.legR, b.legR, t),
  kneeL: mix(a.kneeL, b.kneeL, t),
  kneeR: mix(a.kneeR, b.kneeR, t),
  foot: mix(a.foot, b.foot, t),
  footL: mix(a.footL, b.footL, t),
  footR: mix(a.footR, b.footR, t),
});

/** One leg, at its place in the step. */
const leg = (at: number) => {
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
export function running(phase: number) {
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
export function waiting(t: number, i: number) {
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
const reach = ([thigh]: Bend, knee: number) =>
  THIGH * Math.cos(thigh) + SHIN * Math.cos(thigh + knee);
/** How high the hips are when the lowest foot stands on the floor. */
export function hipsOver(p: Body) {
  return ANKLE + Math.max(reach(p.legL, p.kneeL), reach(p.legR, p.kneeR));
}

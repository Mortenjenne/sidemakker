// Standing in the plane, and running down the ramp and out.
import * as THREE from "three";
import { UP, V, around, ease, facing } from "./curves";
import { blend, hipsOver, running, waiting } from "./figure";
import type { Jump, Moment } from "./jump";
import { CABIN, HIPS, RUN, floorAt, planeAt } from "./plane-path";
import { POSES } from "./poses";

/** How long one step is. */
const STEP = 1.2;
/** The ramp is at the back of the plane. */
export const BACK = V(-1, 0, 0);

/**
 * They stand still, and then run so that they reach the end of the ramp exactly when they jump.
 * Tells how far they have run, and from 0 to 1 how much they are running.
 */
function runOf({ stand, exit }: Jump, t: number) {
  const long = stand.x - CABIN.edge;
  const soft = 0.3;
  const ahead = (long - RUN * (exit - t)) / soft;
  const gone = ahead > 30 ? ahead * soft : Math.log1p(Math.exp(ahead)) * soft;
  return { gone, x: stand.x - Math.min(gone, long), pace: 1 / (1 + Math.exp(-ahead)) };
}

function bodyOf({ i, exit }: Jump, t: number, gone: number, pace: number) {
  // The feet follow the way they have run, so they never slide.
  const run = running((gone / STEP) * Math.PI + (i % 2) * Math.PI);
  let body = blend(waiting(t, i), POSES.ready, 0.55 * ease(t, 6, 7) * (1 - pace));
  body = blend(body, run, ease(pace, 0.02, 0.75));
  body = blend(body, POSES.push, ease(t, exit - 0.2, exit - 0.06));
  return blend(body, POSES.leap, ease(t, exit - 0.07, exit + 0.16));
}

export function inPlane(jump: Jump, t: number): Moment {
  const { stand, exit } = jump;
  const { gone, x, pace } = runOf(jump, t);
  const body = bodyOf(jump, t, gone, pace);
  const push = ease(t, exit - 0.2, exit - 0.06);
  // In the air for a moment in every step.
  const lift = 0.045 * pace * (1 - push) * (1 - Math.cos((gone / STEP) * Math.PI * 2)) * 0.5;
  const shake = Math.sin(t * 7.3) * 0.006 + Math.sin(t * 11.9) * 0.004;
  const sway = Math.sin(t * 1.1 + 0.4) * 0.025;
  const near = stand.z * (1 - 0.2 * ease(x, CABIN.first, CABIN.edge));
  const hips = THREE.MathUtils.lerp(hipsOver(body) + lift, HIPS, ease(t, exit - 0.1, exit));
  return {
    position: planeAt(t).add(V(x, floorAt(x) + hips + shake * (1 - pace), near)),
    turn: around(V(1, 0, 0), sway * (1 - pace)).multiply(facing(UP, BACK)),
    body,
    canopy: 0,
  };
}

// Under the parachute: the jolt when it opens, around the school, and down through the open roof.
import * as THREE from "three";
import { UP, V, clamp, ease, facing, way } from "./curves";
import { FALLING } from "./dive";
import { blend } from "./figure";
import type { Jump, Moment } from "./jump";
import { POSES } from "./poses";

const WHOLE = Math.PI * 2;

/** Around which side of the school they are while they glide, as an angle that never jumps. */
function sideAt({ i, round, open, land }: Jump, t: number) {
  return round + (i % 2 ? -1 : 1) * 2.6 * ease(t, open + 1.6, land - 3.4);
}

/** The way from the one who glides and in towards the school. */
export function inwards(jump: Jump, t: number) {
  const angle = sideAt(jump, t);
  return V(-Math.cos(angle), 0, -Math.sin(angle));
}

function glideAt(jump: Jump, t: number) {
  const { gate, hanging } = jump;
  const from = jump.open + 1.6;
  const to = jump.land - 3.4;
  const left = 1 - ease(clamp((t - from) / (to - from)), 0, 1);
  const angle = sideAt(jump, t);
  const radius = jump.radius * left;
  const height = way(
    [V(0, hanging.y, 0), V(0, -15, 0)],
    [V(0, gate.y, 0), V(0, -2.4, 0)],
    to - from,
    t - from,
  ).y;
  return V(gate.x + Math.cos(angle) * radius, height, gate.z + Math.sin(angle) * radius);
}

/** Which way they glide, as an angle that never jumps either. */
function headingAt(jump: Jump, t: number) {
  const step = glideAt(jump, t + 0.1).sub(glideAt(jump, t));
  const side = sideAt(jump, t);
  const ahead = (((Math.atan2(step.z, step.x) - side) % WHOLE) + WHOLE) % WHOLE;
  return side + (jump.i % 2 ? ahead - WHOLE : ahead);
}

/** From how they lie when they open, along the glide, and at last the way the chair faces. */
function faceAt(jump: Jump, t: number) {
  const { open, land } = jump;
  const [first, final] = [open + 1.7, land - 3.7];
  const start = WHOLE * Math.round(headingAt(jump, first) / WHOLE);
  const last = headingAt(jump, final);
  const chair = WHOLE * Math.round((last - jump.faces) / WHOLE) + jump.faces;
  const glide = headingAt(jump, Math.min(final, Math.max(first, t)));
  let angle = THREE.MathUtils.lerp(start, glide, ease(t, open + 0.2, open + 3));
  angle = THREE.MathUtils.lerp(angle, chair, ease(t, land - 5.4, land - 2.2));
  return V(Math.cos(angle), 0, Math.sin(angle));
}

function placeOf(jump: Jump, t: number) {
  const { open, land, opening, hanging, gate, seat } = jump;
  const since = t - open;
  if (since < 1.6) return way([opening, FALLING], [hanging, V(2, -15, 1)], 1.6, since);
  if (t < land - 3.4) return glideAt(jump, t);
  // In over the chair first, and then straight down, so nobody meets a wall or the next table.
  const down = t - land + 3.4;
  const { y } = way([gate, V(0, -2.4, 0)], [seat, V(0, -0.5, 0)], 3.4, down);
  return gate
    .clone()
    .lerp(seat, ease(down, 0, 1.7))
    .setY(y);
}

function bodyOf({ i, open, land }: Jump, t: number, swing: number) {
  const since = t - open;
  let body = blend(POSES.pull, POSES.hang, ease(since, 0.35, 1.5));
  const loose = ease(since, 0, 0.6);
  body.legL[0] += (Math.sin(t * 1.5 + i) * 0.12 - swing * 0.5) * loose;
  body.legR[0] += (Math.sin(t * 1.5 + i + 0.5) * 0.12 - swing * 0.5) * loose;
  body = blend(body, POSES.brake, ease(t, land - 3.2, land - 1.8));
  return blend(body, POSES.sit, ease(t, land - 1.1, land - 0.05));
}

/** How far the parachute is open. It pops a little too far, and is packed again right before the chair. */
function canopyAt({ open, land }: Jump, t: number) {
  const since = t - open;
  const out = ease(since, 0.05, 0.95);
  const pop =
    since > 0.5 ? 1 + Math.exp(-(since - 0.5) * 3) * Math.sin((since - 0.5) * 9) * 0.12 : 1;
  return out * pop * (1 - ease(t, land - 1.5, land - 0.35));
}

const tilted = (forwards: number, aside: number) =>
  new THREE.Quaternion().setFromEuler(new THREE.Euler(forwards, 0, aside));

export function underCanopy(jump: Jump, t: number): Moment {
  const { i, open, land } = jump;
  const since = t - open;
  const home = ease(t, land - 4.6, land - 2.2);
  const face = faceAt(jump, t);
  const upright = facing(UP, face);
  // The jolt: from head first to hanging, swinging past and back again.
  const swing =
    Math.exp(-since * 1.25) * Math.cos(since * 3.6) * 0.95 +
    Math.sin(t * 1.5 + i) * 0.05 * (1 - home);
  const lean = (i % 2 ? -1 : 1) * 0.3 * ease(t, open + 2, open + 5) * (1 - home);
  const hanging = upright.clone().multiply(tilted(-swing, lean));
  return {
    position: placeOf(jump, t),
    turn: facing(face, V(0, -1, 0)).slerp(hanging, ease(since, 0, 0.75)),
    body: bodyOf(jump, t, swing),
    canopy: canopyAt(jump, t),
    canopyTurn: upright.clone().multiply(tilted(-swing * 0.25, lean)),
  };
}

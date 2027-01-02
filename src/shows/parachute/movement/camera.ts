// The director. There are no cuts: it begins among the class in the plane and jumps out after them.
// Then the camera stays behind and above the students, like in a battle royale game, over the houses and
// the lake and all the way down to their seats.
import * as THREE from "three";
import { V, ease } from "./curves";
import { inwards } from "./glide";
import { ENDING, isWholeClass, momentOf, type Jump } from "./jump";
import { planeAt } from "./plane-path";

const between = (a: THREE.Vector3, b: THREE.Vector3, s: number) => a.clone().lerp(b, s);

/** Where the camera is, what it looks at, and how wide it sees. */
type View = { from: THREE.Vector3; to: THREE.Vector3; fov: number };
const view = (from: THREE.Vector3, to: THREE.Vector3, fov: number): View => ({ from, to, fov });
const blend = (a: View, b: View, s: number) =>
  view(between(a.from, b.from, s), between(a.to, b.to, s), a.fov + (b.fov - a.fov) * s);

const towards = (yaw: number, pitch: number) =>
  V(Math.cos(yaw) * Math.cos(pitch), Math.sin(pitch), Math.sin(yaw) * Math.cos(pitch));

/** Where someone is before the whole class has landed. */
const placeOf = (jump: Jump, t: number) => momentOf(jump, t, Infinity).position;

/** A handheld camera is never quite still. */
const shaken = (t: number, much: number) =>
  V(
    Math.sin(t * 3.1) * 0.5 + Math.sin(t * 7.7) * 0.3,
    Math.sin(t * 4.3 + 1) * 0.6 + Math.sin(t * 9.1) * 0.35,
    Math.sin(t * 2.7 + 2) * 0.6 + Math.sin(t * 8.3) * 0.3,
  ).multiplyScalar(much);

/**
 * In the plane: past the faces of the class to the back of the line, around towards the ramp while
 * it opens, and then right behind the last one, running and jumping too.
 */
function inThePlane(t: number, last: Jump) {
  const plane = planeAt(t);
  const walk = ease(t, -0.8, 5);
  const turn = ease(t, 2.3, 4.9);
  const back = placeOf(last, Math.max(t, 0)).sub(plane);
  const behind = back.x + 1.75;
  const jumping = ease(t, last.exit - 0.9, last.exit);
  const from = V(
    -7.9 + (behind + 7.9) * walk,
    THREE.MathUtils.lerp(1.6 + 0.35 * turn, back.y + 0.62, jumping),
    0.08 * Math.sin(walk * 9),
  );
  const look = towards(Math.PI * turn, -0.02 - 0.09 * turn - 0.12 * jumping);
  return { from: from.add(plane).add(shaken(t, 0.012 + 0.014 * jumping)), look, fov: 60 };
}

/** Behind and above everyone who is falling, so close that some of them are right beside us. */
function overAll(t: number, jumps: readonly Jump[]) {
  const middle = V(0, 0, 0);
  let weight = 0;
  const out = jumps.map((jump) => {
    const w = ease(t, jump.exit - 0.2, jump.exit + 0.9) + 1e-6;
    const position = placeOf(jump, Math.max(t, jump.exit));
    middle.addScaledVector(position, w);
    weight += w;
    return { position, w };
  });
  middle.divideScalar(weight);
  const sum = out.reduce((all, { position, w }) => all + position.distanceToSquared(middle) * w, 0);
  const spread = Math.sqrt(sum / weight);
  const forward = middle.clone().negate().setY(0).normalize();
  const away = 3 + spread * 0.95;
  return { middle, forward, away, fov: 62 };
}

/** Out of the plane after them, and then around them until the way to the school is ahead. */
function theFall(t: number, jumps: readonly Jump[], last: Jump) {
  const { middle, forward, away, fov } = overAll(t, jumps);
  const inside = inThePlane(t, last);
  const s = ease(t, last.exit + 0.25, last.exit + 3.9);
  const close = ease(t, last.exit + 0.1, last.exit + 2.3);
  const first = inside.from.clone().sub(middle);
  const angle = Math.atan2(first.z, first.x);
  let goal = Math.atan2(-forward.z, -forward.x);
  while (goal < angle) goal += Math.PI * 2;
  const round = angle + (goal - angle) * s;
  const far = THREE.MathUtils.lerp(Math.hypot(first.x, first.z), away, close);
  const high = THREE.MathUtils.lerp(first.y, 1 + away * 0.55, close);
  const from = middle.clone().add(V(Math.cos(round) * far, high, Math.sin(round) * far));
  const look = middle.clone().addScaledVector(forward, s).sub(from).normalize();
  look.lerp(inside.look, 1 - ease(t, last.exit - 0.5, last.exit + 1.3)).normalize();
  return view(from, from.clone().addScaledVector(look, 20), inside.fov + (fov - inside.fov) * s);
}

/** Behind and above the one we follow, on the way to the school. */
function follow(t: number, lead: Jump, who: THREE.Vector3, wide: boolean) {
  const forward = inwards(lead, t);
  const open = ease(t, lead.open - 0.4, lead.open + 2.4);
  // The camera falls on for a moment when the parachute opens, so you feel the jolt.
  const jolt =
    ease(t, lead.open, lead.open + 0.8) * (1 - ease(t, lead.open + 0.9, lead.open + 3.4));
  const back = (wide ? 4.6 : 3.8) + open * (wide ? 21 : 9);
  const up = 3.4 + open * (wide ? 15 : 7.5) - jolt * 7;
  const ahead = 3 + open * 9;
  return view(
    who
      .clone()
      .addScaledVector(forward, -back)
      .add(V(0, up, 0)),
    who
      .clone()
      .addScaledVector(forward, ahead)
      .add(V(0, -2.6 - open * 3, 0)),
    66 - open * 6,
  );
}

/** Over the class in its room, or close to the only one there is. */
function landing(t: number, lead: Jump, start: number, end: number, wide: boolean) {
  const { seat } = lead;
  if (wide) {
    const s = ease(t, start, end);
    return view(
      between(V(4.2, 8.6, 8.2), V(-1.2, 7.4, 7.2), s),
      between(V(0, 0.6, -1.4), V(0, 0.2, -0.9), s),
      58,
    );
  }
  const s = ease(t, start, lead.land + 1);
  return view(
    between(V(0.6, 4.6, 2.2), V(-0.7, 1.5, -2.7), s),
    seat.clone().add(V(0.1, 0.42 + 2.6 * (1 - ease(t, start, lead.land)), 0)),
    50,
  );
}

/**
 * Places the camera, and tells how much it is inside the plane. We follow the first of `jumps`, and
 * `end` is when the last one has landed. With one jumper the landing is seen close by, with a whole
 * class the whole room is in the picture.
 */
export function direct(
  camera: THREE.PerspectiveCamera,
  t: number,
  jumps: readonly Jump[],
  end: number,
) {
  const wide = isWholeClass(jumps);
  const [lead, last] = [jumps[0]!, jumps.at(-1)!];
  const down = lead.land - 4.6;
  const who = placeOf(lead, Math.min(t, lead.land));

  let now = theFall(Math.min(t, lead.open + 4), jumps, last);
  if (t > lead.open)
    now = blend(now, follow(t, lead, who, wide), ease(t, lead.open + 0.3, lead.open + 4));
  if (t > down) now = blend(now, landing(t, lead, down, end, wide), ease(t, down, down + 3.6));
  if (wide) {
    // Down behind the class while it cheers: the board, the lake and the sunset.
    const close = view(V(1.4, 4.9, 5.5), V(-0.5, 1.2, -4), 60);
    now = blend(now, close, ease(t, end + 0.6, end + 2.8));
  }
  // At the end the room becomes the drawing that it came from.
  const up = ease(t, end + ENDING.drawing, end + 9.6);
  now = blend(now, view(V(0, 13.2, 0.02), V(0, 0, 0), 50), up);

  camera.position.copy(now.from);
  camera.up.set(0, 1 - up * 0.999, -up).normalize();
  camera.fov = now.fov;
  camera.lookAt(now.to);
  camera.updateProjectionMatrix();
  return 1 - ease(t, last.exit - 0.7, last.exit + 0.5);
}

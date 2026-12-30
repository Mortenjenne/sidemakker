// The director. After the jump there are no cuts: the camera stays behind and above the students,
// like in a battle royale game, over the houses and the lake and all the way down to their seats.
import * as THREE from "three";
import { ease, planeAt } from "./jump.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const between = (a, b, s) => a.clone().lerp(b, s);

/** Where the camera is, what it looks at, and how wide it sees. */
const view = (from, to, fov) => ({ from, to, fov });
const blend = (a, b, s) =>
  view(between(a.from, b.from, s), between(a.to, b.to, s), a.fov + (b.fov - a.fov) * s);

/** Inside the plane, and then outside its door when the first one jumps. */
function atThePlane(t, who) {
  const plane = planeAt(t);
  if (t < 4.35) {
    const s = ease(t, 0, 4.35);
    return view(
      plane.clone().add(between(V(2.75, 1.45, -0.6), V(2.2, 1.35, -0.62), s)),
      plane.clone().add(between(V(-0.4, 1.3, 0.75), V(-1, 1.1, 0.2), s)),
      62,
    );
  }
  const s = ease(t, 4.35, 6.5);
  return view(
    plane.clone().add(between(V(2.6, 0.5, 6.4), V(3.6, -0.9, 6.8), s)),
    between(plane.clone().add(V(0, 1.1, 1)), who, ease(t, 5.4, 6.3)),
    50,
  );
}

/** Behind and above the one we follow, on the way to the school. */
function follow(t, lead, who, wide) {
  const forward = who.clone().negate().setY(0).normalize();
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
function landing(t, lead, start, end, wide) {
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
    between(V(0.6, 4.6, 2.2), V(-1.1, 1.55, -3.5), s),
    seat.clone().add(V(0.1, 0.42 + 2.6 * (1 - ease(t, start, lead.land)), 0)),
    50,
  );
}

/**
 * Places the camera. `lead` is the jumper we follow, `end` is when the last one has landed.
 * With one jumper the landing is seen close by, with a whole class the whole room is in the picture.
 */
export function direct(camera, t, lead, count, end) {
  const wide = count > 2;
  const down = lead.land - 4.6;
  const who = lead.at(Math.min(t, lead.land)).position;

  let now = atThePlane(t, who);
  if (t > 6) now = blend(now, follow(t, lead, who, wide), ease(t, 6, 8));
  if (t > down) now = blend(now, landing(t, lead, down, end, wide), ease(t, down, down + 3.6));
  if (wide) {
    // Down behind the class while it cheers: the board, the lake and the sunset.
    const close = view(V(1.4, 4.9, 5.5), V(-0.5, 1.2, -4), 60);
    now = blend(now, close, ease(t, end + 0.6, end + 2.8));
  }
  // At the end the room becomes the drawing that it came from.
  const up = ease(t, end + 6.2, end + 9.6);
  now = blend(now, view(V(0, 13.2, 0.02), V(0, 0, 0), 50), up);

  camera.position.copy(now.from);
  camera.up.set(0, 1 - up * 0.999, -up).normalize();
  camera.fov = now.fov;
  camera.lookAt(now.to);
  camera.updateProjectionMatrix();
}

// The director: which picture is shown when. Cuts between pictures, and slow moves inside them.
import * as THREE from "three";
import { ease, planeAt } from "./jump.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const between = (a, b, s) => a.clone().lerp(b, s);

function point(camera, from, to, fov) {
  camera.position.copy(from);
  camera.up.set(0, 1, 0);
  camera.fov = fov;
  camera.lookAt(to);
  camera.updateProjectionMatrix();
}

/** The landing, and at the end the room becomes the drawing that it came from. */
function directLanding(camera, t, lead, { wide, landing, end }) {
  const seat = lead.seat;
  const s = ease(t, landing, wide ? end : lead.land + 1);
  const from = wide
    ? between(V(3.4, 5.3, -6.3), V(-1.6, 4.7, -5.7), s)
    : between(V(1.6, 3.4, -3.3), V(-1.25, 1.6, -3.5), s);
  const to = wide
    ? between(V(0, 1.2, 1.2), V(0, 0.25, 1), s)
    : between(
        seat.clone().add(V(0.4, 3.4, 0)),
        seat.clone().add(V(0.15, 0.42, 0)),
        ease(t, landing, lead.land),
      );

  // From behind, over the heads of the class: the board, the lake and the sunset.
  if (t > end + 1.7 && t < end + 5.6) {
    const slow = ease(t, end + 1.2, end + 6);
    point(camera, between(V(2.6, 2.5, 5.4), V(1.2, 2.9, 6.2), slow), V(-0.5, 1.35, -4), 58);
    return;
  }

  const up = ease(t, end + 6.2, end + 9.6);
  point(
    camera,
    between(from, V(0, 13.2, 0.02), up),
    between(to, V(0, 0, 0), up),
    wide ? 60 - up * 10 : 46,
  );
  if (up > 0) {
    camera.up.set(0, 1 - up * 0.999, -up).normalize();
    camera.lookAt(between(to, V(0, 0, 0), up));
  }
}

/**
 * Places the camera. `lead` is the jumper we follow, `end` is when the last one has landed.
 * With one jumper the landing is seen close by, with a whole class the whole room is in the picture.
 */
export function direct(camera, t, lead, count, end) {
  const landing = lead.land - 3.6;
  const wide = count > 2;
  const plane = planeAt(t);
  const who = lead.at(t);
  const set = (from, to, fov) => point(camera, from, to, fov);

  if (t < 4.35) {
    const s = ease(t, 0, 4.35);
    return set(
      plane.clone().add(between(V(2.75, 1.45, -0.6), V(2.2, 1.35, -0.62), s)),
      plane.clone().add(between(V(-0.4, 1.3, 0.75), V(-1, 1.1, 0.2), s)),
      62,
    );
  }
  if (t < 6.5) {
    const s = ease(t, 4.35, 6.5);
    const door = plane.clone().add(V(0, 1.1, 1));
    return set(
      plane.clone().add(between(V(2.6, 0.5, 6.4), V(3.6, -0.9, 6.8), s)),
      between(door, who.position, ease(t, 5.4, 6.3)),
      50,
    );
  }
  if (t < 9.2) {
    const s = ease(t, 6.5, 9.2);
    return set(
      who.position.clone().add(between(V(2.7, -1.2, 2.5), V(1.5, -2.1, 1.9), s)),
      who.position.clone().add(V(0, 0.4, 0)),
      56,
    );
  }
  // With a whole class the camera looks up at the others, who fall after the first one, and then
  // it sees every parachute open.
  if (wide && t < 13.2) {
    const s = ease(t, 9.2, 13.2);
    return set(
      who.position.clone().add(between(V(2.1, -2.7, 1.9), V(-3.4, -3.6, 3.4), s)),
      who.position.clone().add(between(V(-0.7, 2.4, -0.6), V(0.9, 4.2, -0.9), s)),
      72,
    );
  }
  if (wide && t < 18.6) {
    const s = ease(t, 13.2, 18.6);
    return set(
      who.position.clone().add(between(V(-15, -5, -15), V(-27, 9, -23), s)),
      who.position.clone().add(between(V(3, 3, 3), V(4, 1, 4), s)),
      62,
    );
  }
  if (t < 12.7) {
    const s = ease(t, 9.2, 12.7);
    return set(
      who.position.clone().add(between(V(-1.5, 2.9, 1.5), V(-0.6, 2.1, 1.9), s)),
      who.position.clone().add(V(0.4, -5, -1.6)),
      66,
    );
  }
  if (t < 17.4) {
    // The camera falls on for a moment when the parachute opens, so you feel the jolt.
    const jolt =
      ease(t, lead.open, lead.open + 0.9) * (1 - ease(t, lead.open + 1.2, lead.open + 3.2));
    const s = ease(t, 12.7, 17.4);
    const from = between(V(-2.6, -0.6, 2.7), V(-6.8, -0.8, 7.6), s).add(V(0, -7 * jolt, 0));
    return set(
      who.position.clone().add(from),
      who.position.clone().add(V(0, 1.2 + 1.2 * s, 0)),
      56,
    );
  }
  // From over the lake, with the school's front as you know it from the street.
  if (t > landing - 5.4 && t < landing - 1.4) {
    const s = ease(t, landing - 5.4, landing - 1.4);
    return set(
      between(V(17, 8, -50), V(10, 1.5, -29), s),
      between(V(2, who.position.y * 0.45, 4), V(3, 3.5, 6), s),
      58,
    );
  }
  if (t < landing) {
    const s = ease(t, wide ? 18.6 : 17.4, landing);
    const away = who.position.clone().setY(0).normalize();
    const from = who.position
      .clone()
      .addScaledVector(away, 9.5)
      .add(V(0, 7.5 - s * 2.5, 0));
    return set(
      from,
      between(who.position.clone().add(V(0, 0.5, 0)), V(0, 0, 0), 0.1 + 0.1 * s),
      58,
    );
  }

  return directLanding(camera, t, lead, { wide, landing, end });
}

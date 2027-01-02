// Where every jumper is, which way they are turned and what their body does, at any time.
// It depends on nothing but the time, so the show can start anywhere and always looks the same.
import type * as THREE from "three";
import { V } from "./curves";
import { dive } from "./dive";
import { underCanopy } from "./glide";
import { inPlane } from "./in-plane";
import { CABIN, HIPS, RUN, SPEED, floorAt, planeAt } from "./plane-path";
import type { Body } from "./poses";
import { SITTING, seated } from "./seated";
import { seatOf } from "./seats";

const FIRST_JUMP = 8.2;
/** How high the canopy flies above the shoulders. */
export const LINES = 4.1;

/** Someone at one moment. */
export type Moment = {
  position: THREE.Vector3;
  turn: THREE.Quaternion;
  body: Body;
  /** How far the parachute is open: 0 is in its bag, and it is a little more than 1 when it pops. */
  canopy: number;
  /** Which way the parachute is turned, when it isn't the way of the one who hangs in it. */
  canopyTurn?: THREE.Quaternion;
};

/** Everything that is decided about a jump before it begins. */
export type Jump = ReturnType<typeof jumpOf>;

/** The times when jumper number `i` jumps out, opens the parachute and lands. */
function timesOf(i: number) {
  const pair = Math.floor(i / 2);
  return {
    exit: FIRST_JUMP + pair * 0.3 + (i % 2) * 0.08,
    // The last ones dive faster and catch up, so the whole class falls together before they open.
    open: 17 + i * 0.045,
    land: 32 + pair * 1.75 + (i % 2) * 0.55,
  };
}

/** Where they are when they have caught up, when they open, and when they hang under the parachute. */
function placesOf(i: number) {
  const round = i * 2.4 + 0.6;
  const out = i === 0 ? 0 : 3 + i * 0.4;
  const near = i === 0 ? 0 : 2.2 + i * 0.3;
  // Over the lake, a little west of the school.
  const opening = V(
    Math.cos(round) * out - 48,
    140 + ((i * 7) % 24) * 0.7,
    Math.sin(round) * out - 78,
  );
  return {
    together: V(
      Math.cos(round) * near - 63,
      140 + 44 * 3 + ((i * 7) % 24) * 0.4,
      Math.sin(round) * near - 90,
    ),
    opening,
    // Then they spread out, so there is room for the parachutes.
    hanging: opening
      .clone()
      .add(V(5 + Math.cos(round) * out * 1.3, -45, 3 + Math.sin(round) * out * 1.3)),
  };
}

export function jumpOf(i: number) {
  const times = timesOf(i);
  const places = placesOf(i);
  const side = i % 2 ? 1 : -1;
  const stand = V(CABIN.first + Math.floor(i / 2) * CABIN.gap, 0, side * CABIN.side);
  const seat = seatOf(i).setY(SITTING);
  // They come in from each their own side, so two parachutes over one table never touch.
  const gate = seat.clone().add(V(side * 2.3, 8.2, 1.6));
  const [dx, dz] = [places.hanging.x - gate.x, places.hanging.z - gate.z];
  return {
    i,
    side,
    ...times,
    ...places,
    stand,
    /** Where they leave the ramp, and how fast. */
    edge: planeAt(times.exit).add(V(CABIN.edge, floorAt(CABIN.edge) + HIPS, stand.z * 0.8)),
    speed: V(SPEED - RUN, 1.5, side * 1.4),
    seat,
    /** Where they stop gliding around the school and come down through the roof. */
    gate,
    /** Where they begin to glide, seen from the gate. */
    round: Math.atan2(dz, dx),
    radius: Math.hypot(dx, dz),
  };
}

/** What happens when everyone is down, in seconds after the last one landed. */
export const ENDING = { cheer: 0.4, drawing: 6.2, over: 14 };

/** With only one or two, everything is seen close by. */
export const isWholeClass = (jumps: readonly Jump[]) => jumps.length > 2;

/** When the last one has landed. */
export const endOf = (jumps: readonly Jump[]) => Math.max(...jumps.map(({ land }) => land));

/** `everyone` is when they all cheer together. */
export function momentOf(jump: Jump, t: number, everyone: number): Moment {
  if (t < jump.exit) return inPlane(jump, t);
  if (t < jump.open) return dive(jump, t);
  if (t < jump.land) return underCanopy(jump, t);
  return seated(jump, t, everyone);
}

/** The canopy's middle, above the shoulders of someone who hangs in it. */
export function canopyOver({ position, turn, canopy, canopyTurn = turn }: Moment) {
  const above = V(0, 0.32 + LINES * (0.45 + 0.55 * Math.min(1, canopy)), 0);
  return position.clone().add(above.applyQuaternion(canopyTurn));
}
